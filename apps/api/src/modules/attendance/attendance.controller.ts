import {
  Body, Controller, Get, Injectable, NotFoundException, Param, Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsIn, IsUUID, ValidateNested } from 'class-validator';
import { AttendanceStatus } from '@prisma/client';
import { AuditService } from '../../core/audit.service';
import { CurrentUser, RequirePermissions, SchoolId } from '../../core/auth/decorators';
import { NotifyService } from '../../core/notify.service';
import { P } from '../../core/permissions';
import { PrismaService } from '../../core/prisma.service';
import { RequestUser } from '../../core/types';

class MarkDto {
  @IsUUID() studentId!: string;
  @IsIn(['PRESENT', 'LATE', 'ABSENT', 'EXCUSED']) status!: AttendanceStatus;
}
class SaveSheetDto {
  @IsArray() @ValidateNested({ each: true }) @Type(() => MarkDto) marks!: MarkDto[];
}

@Injectable()
export class AttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notify: NotifyService,
  ) {}

  async roster(schoolId: string, sessionId: string) {
    const session = await this.prisma.classSession.findFirst({
      where: { id: sessionId, schoolId, deletedAt: null },
      include: {
        group: { include: { subject: true } },
        teacher: true,
        room: true,
        attendanceRecords: { where: { deletedAt: null } },
      },
    });
    if (!session) throw new NotFoundException('Séance introuvable.');
    const enrollments = await this.prisma.enrollment.findMany({
      where: { groupId: session.groupId, status: 'ACTIVE', deletedAt: null },
      include: { student: true },
      orderBy: { student: { lastName: 'asc' } },
    });
    const marks = new Map(session.attendanceRecords.map((r) => [r.studentId, r.status]));
    return {
      session: {
        id: session.id,
        date: session.date,
        startMin: session.startMin,
        endMin: session.endMin,
        groupName: session.group.name,
        subjectName: session.group.subject.name,
        subjectCode: session.group.subject.code,
        subjectColor: session.group.subject.color,
        teacherName: `${session.teacher.title || ''} ${session.teacher.lastName}`.trim(),
        roomCode: session.room.code,
      },
      roster: enrollments.map((e) => ({
        enrollmentId: e.id,
        studentId: e.student.id,
        firstName: e.student.firstName,
        lastName: e.student.lastName,
        matricule: e.student.matricule,
        color: e.student.color,
        sessionsRemaining: e.sessionsRemaining,
        mark: marks.get(e.studentId) || null,
      })),
    };
  }

  async saveSheet(schoolId: string, actorId: string, sessionId: string, marks: MarkDto[]) {
    const session = await this.prisma.classSession.findFirst({
      where: { id: sessionId, schoolId, deletedAt: null },
      include: { group: { include: { subject: true } } },
    });
    if (!session) throw new NotFoundException('Séance introuvable.');

    const exhausted: string[] = [];
    await this.prisma.$transaction(async (tx) => {
      for (const m of marks) {
        const enrollment = await tx.enrollment.findFirst({
          where: { studentId: m.studentId, groupId: session.groupId, status: 'ACTIVE', deletedAt: null },
        });
        if (!enrollment) continue;
        const existing = await tx.attendanceRecord.findUnique({
          where: { sessionId_studentId: { sessionId, studentId: m.studentId } },
        });
        const consumes = m.status === 'PRESENT' || m.status === 'LATE';
        if (existing) {
          const wasConsuming = existing.creditConsumed;
          await tx.attendanceRecord.update({
            where: { id: existing.id },
            data: { status: m.status, creditConsumed: consumes, markedById: actorId, updatedBy: actorId },
          });
          if (consumes && !wasConsuming) {
            await tx.enrollment.update({
              where: { id: enrollment.id },
              data: { sessionsRemaining: { decrement: 1 } },
            });
          } else if (!consumes && wasConsuming) {
            await tx.enrollment.update({
              where: { id: enrollment.id },
              data: { sessionsRemaining: { increment: 1 } },
            });
          }
        } else {
          await tx.attendanceRecord.create({
            data: {
              schoolId, sessionId, studentId: m.studentId, enrollmentId: enrollment.id,
              status: m.status, creditConsumed: consumes, markedById: actorId, createdBy: actorId,
            },
          });
          if (consumes) {
            await tx.enrollment.update({
              where: { id: enrollment.id },
              data: { sessionsRemaining: { decrement: 1 } },
            });
          }
        }
        const after = await tx.enrollment.findUnique({ where: { id: enrollment.id } });
        if (after && after.sessionsRemaining <= 0) exhausted.push(m.studentId);
      }
      const records = await tx.attendanceRecord.findMany({ where: { sessionId, deletedAt: null } });
      const present = records.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
      await tx.classSession.update({
        where: { id: sessionId },
        data: { presentCount: present, totalCount: records.length, status: 'DONE', updatedBy: actorId },
      });
    });

    const presentCount = marks.filter((m) => m.status === 'PRESENT' || m.status === 'LATE').length;
    this.audit.log({
      schoolId, actorId, action: 'attendance.save', entityType: 'ClassSession',
      entityId: sessionId, after: { marks: marks.length, present: presentCount },
    });
    this.notify.emit({
      schoolId, type: 'attendance.saved', tone: 'SUCCESS', icon: 'check-circle',
      title: 'Présence enregistrée',
      body: `${session.group.subject.name} ${session.group.name} — ${presentCount}/${marks.length} présents`,
      entityType: 'ClassSession', entityId: sessionId,
    });
    if (exhausted.length > 0) {
      const students = await this.prisma.student.findMany({ where: { id: { in: exhausted } } });
      this.notify.emit({
        schoolId, type: 'credits.exhausted', tone: 'DANGER', icon: 'alert-circle',
        title: `${exhausted.length} élève(s) à relancer`,
        body: `Séances épuisées en ${session.group.subject.name} ${session.group.name} : ${students.map((s) => `${s.firstName} ${s.lastName}`).slice(0, 3).join(', ')}`,
      });
    }
    return this.roster(schoolId, sessionId);
  }
}

@ApiTags('attendance')
@ApiBearerAuth()
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Get('sessions/:id')
  @RequirePermissions(P.ATTENDANCE_READ)
  roster(@SchoolId() schoolId: string, @Param('id') id: string) {
    return this.attendance.roster(schoolId, id);
  }

  @Put('sessions/:id')
  @RequirePermissions(P.ATTENDANCE_MARK)
  save(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Param('id') id: string, @Body() dto: SaveSheetDto) {
    return this.attendance.saveSheet(schoolId, u.userId, id, dto.marks);
  }
}
