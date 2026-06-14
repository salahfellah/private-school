/**
 * Portal module — read-only self-scope for Student and Parent accounts.
 * A Student user sees their own record; a Parent (Guardian) user sees their
 * children. Every sub-resource verifies the requested student belongs to the
 * caller before delegating to the shared students/schedule services.
 */
import {
  Controller, ForbiddenException, Get, Injectable, NotFoundException, Param, Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, RequirePermissions, SchoolId } from '../../core/auth/decorators';
import { P } from '../../core/permissions';
import { PrismaService } from '../../core/prisma.service';
import { parseListQuery, RequestUser } from '../../core/types';
import { ScheduleService } from '../schedule/schedule.service';
import { StudentsService } from '../students/students.service';

@Injectable()
export class PortalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly students: StudentsService,
    private readonly schedule: ScheduleService,
  ) {}

  /** Student ids the user is allowed to read in this school (own + children). */
  async ownedStudentIds(schoolId: string, userId: string): Promise<string[]> {
    const [own, asGuardian] = await Promise.all([
      this.prisma.student.findMany({ where: { schoolId, userId, deletedAt: null }, select: { id: true } }),
      this.prisma.studentGuardian.findMany({
        where: { deletedAt: null, guardian: { userId, schoolId, deletedAt: null }, student: { schoolId, deletedAt: null } },
        select: { studentId: true },
      }),
    ]);
    return [...new Set([...own.map((s) => s.id), ...asGuardian.map((g) => g.studentId)])];
  }

  private async assertOwned(schoolId: string, userId: string, studentId: string) {
    const ids = await this.ownedStudentIds(schoolId, userId);
    if (!ids.includes(studentId)) throw new ForbiddenException('Accès non autorisé à cet élève.');
  }

  async me(schoolId: string, userId: string) {
    const ids = await this.ownedStudentIds(schoolId, userId);
    if (!ids.length) return { students: [] };
    const students = await Promise.all(ids.map((id) => this.students.getOne(schoolId, id)));
    return {
      students: students.map((s: any) => ({
        id: s.id, firstName: s.firstName, lastName: s.lastName, matricule: s.matricule,
        level: s.level, color: s.color, paymentStatus: s.paymentStatus,
        monthlyTotal: s.monthlyTotal, paidThisMonth: s.paidThisMonth, outstanding: s.outstanding,
        enrollments: (s.enrollments || []).filter((e: any) => e.status === 'ACTIVE'),
      })),
    };
  }

  async studentSchedule(schoolId: string, userId: string, studentId: string) {
    await this.assertOwned(schoolId, userId, studentId);
    return this.schedule.listSlots(schoolId, { studentId });
  }

  async payments(schoolId: string, userId: string, studentId: string, query: Record<string, any>) {
    await this.assertOwned(schoolId, userId, studentId);
    return this.students.payments(schoolId, studentId, parseListQuery(query));
  }

  async attendance(schoolId: string, userId: string, studentId: string, query: Record<string, any>) {
    await this.assertOwned(schoolId, userId, studentId);
    return this.students.attendance(schoolId, studentId, parseListQuery(query));
  }
}

@ApiTags('portal')
@ApiBearerAuth()
@Controller('portal')
export class PortalController {
  constructor(private readonly portal: PortalService) {}

  @Get('me')
  @RequirePermissions(P.PORTAL_SELF_READ)
  me(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser) {
    return this.portal.me(schoolId, u.userId);
  }

  @Get('students/:id/schedule')
  @RequirePermissions(P.PORTAL_SELF_READ)
  studentSchedule(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Param('id') id: string) {
    return this.portal.studentSchedule(schoolId, u.userId, id);
  }

  @Get('students/:id/payments')
  @RequirePermissions(P.PORTAL_SELF_READ)
  payments(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Param('id') id: string, @Query() q: Record<string, any>) {
    return this.portal.payments(schoolId, u.userId, id, q);
  }

  @Get('students/:id/attendance')
  @RequirePermissions(P.PORTAL_SELF_READ)
  attendance(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Param('id') id: string, @Query() q: Record<string, any>) {
    return this.portal.attendance(schoolId, u.userId, id, q);
  }
}
