import {
  Body, ConflictException, Controller, Delete, Get, Injectable, NotFoundException,
  Param, Patch, Post, Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsEmail, IsIn, IsNumber, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';
import { AuditService } from '../../core/audit.service';
import { CurrentUser, RequirePermissions, SchoolId } from '../../core/auth/decorators';
import { P } from '../../core/permissions';
import { PrismaService } from '../../core/prisma.service';
import { RequestUser } from '../../core/types';

class TeacherDto {
  @IsString() @MinLength(1) firstName!: string;
  @IsString() @MinLength(1) lastName!: string;
  @IsOptional() @IsString() title?: string;
  @IsOptional() @IsString() specialty?: string;
  @IsOptional() @IsNumber() @Min(0) ratePerSession?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(100) revenueSharePct?: number;
  @IsOptional() @IsIn(['AVAILABLE', 'BUSY', 'ON_LEAVE']) status?: 'AVAILABLE' | 'BUSY' | 'ON_LEAVE';
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() color?: string;
}
class TeacherPatchDto extends TeacherDto {
  @IsOptional() @IsString() declare firstName: string;
  @IsOptional() @IsString() declare lastName: string;
}

@Injectable()
export class TeachersService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async list(schoolId: string, search?: string) {
    const teachers = await this.prisma.teacher.findMany({
      where: {
        schoolId, deletedAt: null,
        ...(search
          ? {
              OR: [
                { firstName: { contains: search, mode: 'insensitive' } },
                { lastName: { contains: search, mode: 'insensitive' } },
                { specialty: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { lastName: 'asc' },
      include: { subjects: { where: { deletedAt: null } } },
    });
    return teachers.map((t) => ({
      id: t.id, title: t.title, firstName: t.firstName, lastName: t.lastName,
      specialty: t.specialty, ratePerSession: Number(t.ratePerSession),
      revenueSharePct: Number(t.revenueSharePct), status: t.status,
      weeklyHours: t.weeklyHours, phone: t.phone, email: t.email, color: t.color,
      subjectCount: t.subjects.length,
      subjects: t.subjects.map((s) => ({ id: s.id, name: s.name, code: s.code })),
    }));
  }

  async create(schoolId: string, actorId: string, dto: TeacherDto) {
    const t = await this.prisma.teacher.create({
      data: { schoolId, ...dto, ratePerSession: dto.ratePerSession ?? 0, createdBy: actorId },
    });
    this.audit.log({ schoolId, actorId, action: 'teacher.create', entityType: 'Teacher', entityId: t.id, after: dto });
    return t;
  }

  async update(schoolId: string, actorId: string, id: string, dto: TeacherPatchDto) {
    const before = await this.prisma.teacher.findFirst({ where: { id, schoolId, deletedAt: null } });
    if (!before) throw new NotFoundException('Enseignant introuvable.');
    const t = await this.prisma.teacher.update({ where: { id }, data: { ...dto, updatedBy: actorId } });
    this.audit.log({ schoolId, actorId, action: 'teacher.update', entityType: 'Teacher', entityId: id, before, after: dto });
    return t;
  }

  async remove(schoolId: string, actorId: string, id: string) {
    const teacher = await this.prisma.teacher.findFirst({
      where: { id, schoolId, deletedAt: null },
      include: { subjects: { where: { deletedAt: null } } },
    });
    if (!teacher) throw new NotFoundException('Enseignant introuvable.');
    if (teacher.subjects.length > 0) {
      throw new ConflictException(
        `Cet enseignant est titulaire de ${teacher.subjects.length} matière(s). Réassignez-les d'abord.`,
      );
    }
    await this.prisma.teacher.update({ where: { id }, data: { deletedAt: new Date(), updatedBy: actorId } });
    this.audit.log({ schoolId, actorId, action: 'teacher.delete', entityType: 'Teacher', entityId: id });
    return { ok: true };
  }

  async schedule(schoolId: string, id: string) {
    return this.prisma.scheduleSlot.findMany({
      where: { schoolId, teacherId: id, deletedAt: null },
      include: { group: { include: { subject: true } }, room: true },
      orderBy: [{ dayOfWeek: 'asc' }, { startMin: 'asc' }],
    });
  }
}

@ApiTags('teachers')
@ApiBearerAuth()
@Controller('teachers')
export class TeachersController {
  constructor(private readonly teachers: TeachersService) {}

  @Get()
  @RequirePermissions(P.TEACHERS_READ)
  list(@SchoolId() schoolId: string, @Query('search') search?: string) {
    return this.teachers.list(schoolId, search);
  }

  @Post()
  @RequirePermissions(P.TEACHERS_CREATE)
  create(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Body() dto: TeacherDto) {
    return this.teachers.create(schoolId, u.userId, dto);
  }

  @Patch(':id')
  @RequirePermissions(P.TEACHERS_UPDATE)
  update(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Param('id') id: string, @Body() dto: TeacherPatchDto) {
    return this.teachers.update(schoolId, u.userId, id, dto);
  }

  @Delete(':id')
  @RequirePermissions(P.TEACHERS_DELETE)
  remove(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Param('id') id: string) {
    return this.teachers.remove(schoolId, u.userId, id);
  }

  @Get(':id/schedule')
  @RequirePermissions(P.SCHEDULE_READ)
  schedule(@SchoolId() schoolId: string, @Param('id') id: string) {
    return this.teachers.schedule(schoolId, id);
  }
}
