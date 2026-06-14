/**
 * Platform module: notifications feed, global search (⌘K), school settings,
 * audit log, notification preferences. Small read-heavy endpoints grouped here.
 */
import {
  Body, Controller, Get, Injectable, NotFoundException, Param, Patch, Post, Put, Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { CurrentUser, RequirePermissions, SchoolId } from '../../core/auth/decorators';
import { AuditService } from '../../core/audit.service';
import { P } from '../../core/permissions';
import { PrismaService } from '../../core/prisma.service';
import { parseListQuery, RequestUser, listMeta } from '../../core/types';

// ---------------------------------------------------------------- notifications

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @RequirePermissions(P.NOTIFICATIONS_READ)
  async list(
    @SchoolId() schoolId: string,
    @CurrentUser() u: RequestUser,
    @Query('unread') unread?: string,
  ) {
    const where: any = {
      schoolId, deletedAt: null,
      OR: [{ userId: null }, { userId: u.userId }],
    };
    if (unread === 'true') where.readAt = null;
    const rows = await this.prisma.notification.findMany({
      where, orderBy: { createdAt: 'desc' }, take: 30,
    });
    const unreadCount = await this.prisma.notification.count({
      where: { schoolId, deletedAt: null, readAt: null, OR: [{ userId: null }, { userId: u.userId }] },
    });
    return { items: rows, unreadCount };
  }

  @Patch(':id/read')
  @RequirePermissions(P.NOTIFICATIONS_READ)
  async read(@SchoolId() schoolId: string, @Param('id') id: string) {
    await this.prisma.notification.updateMany({
      where: { id, schoolId },
      data: { readAt: new Date() },
    });
    return { ok: true };
  }

  @Post('read-all')
  @RequirePermissions(P.NOTIFICATIONS_READ)
  async readAll(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser) {
    await this.prisma.notification.updateMany({
      where: { schoolId, readAt: null, OR: [{ userId: null }, { userId: u.userId }] },
      data: { readAt: new Date() },
    });
    return { ok: true };
  }
}

// ---------------------------------------------------------------- search (⌘K)

@ApiTags('search')
@ApiBearerAuth()
@Controller('search')
export class SearchController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @RequirePermissions(P.SEARCH_READ)
  async search(@SchoolId() schoolId: string, @Query('q') q: string) {
    const query = (q || '').trim();
    if (!query) return { students: [], teachers: [], subjects: [] };
    const contains = { contains: query, mode: 'insensitive' as const };
    const [students, teachers, subjects] = await Promise.all([
      this.prisma.student.findMany({
        where: {
          schoolId, deletedAt: null,
          OR: [{ firstName: contains }, { lastName: contains }, { matricule: contains }],
        },
        take: 8,
      }),
      this.prisma.teacher.findMany({
        where: {
          schoolId, deletedAt: null,
          OR: [{ firstName: contains }, { lastName: contains }, { specialty: contains }],
        },
        take: 5,
      }),
      this.prisma.subject.findMany({
        where: { schoolId, deletedAt: null, OR: [{ name: contains }, { code: contains }] },
        take: 5,
      }),
    ]);
    return {
      students: students.map((s) => ({
        id: s.id, label: `${s.firstName} ${s.lastName}`, sub: s.matricule, color: s.color,
      })),
      teachers: teachers.map((t) => ({
        id: t.id, label: `${t.title || ''} ${t.firstName} ${t.lastName}`.trim(), sub: t.specialty, color: t.color,
      })),
      subjects: subjects.map((s) => ({ id: s.id, label: s.name, sub: s.code, color: s.color })),
    };
  }
}

// ---------------------------------------------------------------- school settings

class SchoolPatchDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() type?: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsString() email?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() wilaya?: string;
  @IsOptional() @IsString() currency?: string;
  @IsOptional() @IsString() locale?: string;
  @IsOptional() @IsString() dateFormat?: string;
  @IsOptional() @IsInt() @Min(0) @Max(6) firstDayOfWeek?: number;
  @IsOptional() @IsNumber() @Min(1) payrollCoefficient?: number;
}

@ApiTags('schools')
@ApiBearerAuth()
@Controller('schools')
export class SchoolsController {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  @Get('current')
  @RequirePermissions(P.SETTINGS_READ)
  async current(@SchoolId() schoolId: string) {
    const school = await this.prisma.school.findFirst({ where: { id: schoolId, deletedAt: null } });
    if (!school) throw new NotFoundException('Établissement introuvable.');
    return { ...school, payrollCoefficient: Number(school.payrollCoefficient) };
  }

  @Patch('current')
  @RequirePermissions(P.SETTINGS_UPDATE)
  async update(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Body() dto: SchoolPatchDto) {
    const before = await this.prisma.school.findUnique({ where: { id: schoolId } });
    const school = await this.prisma.school.update({
      where: { id: schoolId },
      data: { ...dto, updatedBy: u.userId },
    });
    this.audit.log({
      schoolId, actorId: u.userId, action: 'school.update', entityType: 'School',
      entityId: schoolId, before, after: dto,
    });
    return { ...school, payrollCoefficient: Number(school.payrollCoefficient) };
  }
}

// ---------------------------------------------------------------- notification prefs

class NotifPrefsDto {
  @IsOptional() @IsBoolean() general?: boolean;
  @IsOptional() @IsBoolean() attendanceAlerts?: boolean;
  @IsOptional() @IsBoolean() paymentReminders?: boolean;
  @IsOptional() @IsBoolean() weeklyReport?: boolean;
}

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notification-settings')
export class NotificationSettingsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @RequirePermissions(P.NOTIFICATIONS_READ)
  async get(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser) {
    const row = await this.prisma.userNotificationSetting.findUnique({
      where: { userId_schoolId: { userId: u.userId, schoolId } },
    });
    return row || { general: true, attendanceAlerts: true, paymentReminders: true, weeklyReport: false };
  }

  @Put()
  @RequirePermissions(P.NOTIFICATIONS_READ)
  async put(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Body() dto: NotifPrefsDto) {
    return this.prisma.userNotificationSetting.upsert({
      where: { userId_schoolId: { userId: u.userId, schoolId } },
      update: dto,
      create: { userId: u.userId, schoolId, ...dto },
    });
  }
}

// ---------------------------------------------------------------- audit log

@Injectable()
class _noop {}

@ApiTags('audit')
@ApiBearerAuth()
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @RequirePermissions(P.AUDIT_READ)
  async list(@SchoolId() schoolId: string, @Query() query: Record<string, any>) {
    const q = parseListQuery(query);
    const where: any = { schoolId, deletedAt: null };
    if (query.entityType) where.entityType = query.entityType;
    if (query.action) where.action = { contains: query.action };
    const [total, rows] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where, orderBy: { createdAt: 'desc' }, skip: q.skip, take: q.limit,
      }),
    ]);
    const actorIds = [...new Set(rows.map((r) => r.actorId).filter(Boolean))] as string[];
    const actors = actorIds.length
      ? await this.prisma.user.findMany({ where: { id: { in: actorIds } } })
      : [];
    const actorById = new Map(actors.map((a) => [a.id, `${a.firstName} ${a.lastName}`]));
    return {
      data: rows.map((r) => ({
        id: r.id, action: r.action, entityType: r.entityType, entityId: r.entityId,
        actor: r.actorId ? actorById.get(r.actorId) || 'Inconnu' : 'Système',
        at: r.createdAt,
      })),
      meta: listMeta(q.page, q.limit, total),
    };
  }
}
