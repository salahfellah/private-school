import { Controller, Get, Injectable } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermissions, SchoolId } from '../../core/auth/decorators';
import { P } from '../../core/permissions';
import { PrismaService } from '../../core/prisma.service';
import { FinanceService } from '../finance/finance.service';
import { ScheduleService } from '../schedule/schedule.service';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly schedule: ScheduleService,
    private readonly finance: FinanceService,
  ) {}

  async get(schoolId: string) {
    const [sessions, overview] = await Promise.all([
      this.schedule.sessionsForDate(schoolId),
      this.finance.overview(schoolId, '6m'),
    ]);

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const [studentCount, groupCount, teacherCount, attTotal, attPresent, notifications, rooms] =
      await Promise.all([
        this.prisma.student.count({ where: { schoolId, deletedAt: null } }),
        this.prisma.group.count({ where: { schoolId, deletedAt: null } }),
        this.prisma.teacher.count({ where: { schoolId, deletedAt: null } }),
        this.prisma.attendanceRecord.count({
          where: { schoolId, deletedAt: null, createdAt: { gte: weekAgo } },
        }),
        this.prisma.attendanceRecord.count({
          where: { schoolId, deletedAt: null, createdAt: { gte: weekAgo }, status: { in: ['PRESENT', 'LATE'] } },
        }),
        this.prisma.notification.findMany({
          where: { schoolId, deletedAt: null, userId: null },
          orderBy: { createdAt: 'desc' },
          take: 6,
        }),
        this.prisma.room.findMany({ where: { schoolId, deletedAt: null } }),
      ]);

    // Alerts: exhausted/low credits + repeated absences this week.
    const lowCredits = await this.prisma.enrollment.findMany({
      where: { schoolId, status: 'ACTIVE', deletedAt: null, sessionsRemaining: { lte: 1 } },
      include: { student: true, group: { include: { subject: true } } },
      orderBy: { sessionsRemaining: 'asc' },
      take: 8,
    });
    const absences = await this.prisma.attendanceRecord.groupBy({
      by: ['studentId'],
      where: { schoolId, deletedAt: null, status: 'ABSENT', createdAt: { gte: weekAgo } },
      _count: { id: true },
      having: { id: { _count: { gte: 2 } } },
    });
    const absStudents = absences.length
      ? await this.prisma.student.findMany({ where: { id: { in: absences.map((a) => a.studentId) } } })
      : [];
    const alerts = [
      ...lowCredits.map((e) => ({
        studentId: e.student.id,
        name: `${e.student.firstName} ${e.student.lastName}`,
        reason: `${e.sessionsRemaining} séance${e.sessionsRemaining > 1 ? 's' : ''} restante${e.sessionsRemaining > 1 ? 's' : ''}`,
        subject: e.group.subject.name,
        severity: e.sessionsRemaining <= 0 ? 'danger' : 'warning',
      })),
      ...absStudents.map((s) => {
        const count = absences.find((a) => a.studentId === s.id)?._count.id || 2;
        return {
          studentId: s.id,
          name: `${s.firstName} ${s.lastName}`,
          reason: `${count} absences cette semaine`,
          subject: '',
          severity: 'warning',
        };
      }),
    ].slice(0, 6);

    const occupiedNow = new Set(
      sessions.filter((s) => s.status === 'ONGOING').map((s) => s.roomCode),
    );

    return {
      kpis: {
        students: studentCount,
        activeGroups: groupCount,
        teachers: teacherCount,
        collectedMonth: overview.kpis.collectedMonth,
        billedMonth: overview.kpis.billedMonth,
        outstanding: overview.kpis.outstanding,
        unpaid: overview.kpis.unpaidCount,
        partial: overview.kpis.partialCount,
        attendanceRate: attTotal > 0 ? Math.round((attPresent / attTotal) * 100) : 100,
      },
      todaySessions: sessions,
      alerts,
      revenue: overview.series,
      activity: notifications.map((n) => ({
        id: n.id, icon: n.icon, tone: n.tone, title: n.title, body: n.body, at: n.createdAt,
      })),
      rooms: {
        occupied: rooms.filter((r) => occupiedNow.has(r.code) || r.status === 'OCCUPIED').length,
        total: rooms.length,
        capacityUsed: sessions.filter((s) => s.status === 'ONGOING').reduce((sum, s) => sum + s.total, 0),
        capacityTotal: rooms.reduce((sum, r) => sum + r.capacity, 0),
        teachersPresent: new Set(sessions.filter((s) => s.status === 'ONGOING').map((s) => s.teacherName)).size,
        teachersTotal: teacherCount,
      },
    };
  }
}

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  @RequirePermissions(P.DASHBOARD_READ)
  get(@SchoolId() schoolId: string) {
    return this.dashboard.get(schoolId);
  }
}
