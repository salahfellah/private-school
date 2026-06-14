"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardController = exports.DashboardService = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const decorators_1 = require("../../core/auth/decorators");
const permissions_1 = require("../../core/permissions");
const prisma_service_1 = require("../../core/prisma.service");
const finance_service_1 = require("../finance/finance.service");
const schedule_service_1 = require("../schedule/schedule.service");
let DashboardService = class DashboardService {
    constructor(prisma, schedule, finance) {
        this.prisma = prisma;
        this.schedule = schedule;
        this.finance = finance;
    }
    async get(schoolId) {
        const [sessions, overview] = await Promise.all([
            this.schedule.sessionsForDate(schoolId),
            this.finance.overview(schoolId, '6m'),
        ]);
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        const [studentCount, groupCount, teacherCount, attTotal, attPresent, notifications, rooms] = await Promise.all([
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
        const occupiedNow = new Set(sessions.filter((s) => s.status === 'ONGOING').map((s) => s.roomCode));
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
};
exports.DashboardService = DashboardService;
exports.DashboardService = DashboardService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        schedule_service_1.ScheduleService,
        finance_service_1.FinanceService])
], DashboardService);
let DashboardController = class DashboardController {
    constructor(dashboard) {
        this.dashboard = dashboard;
    }
    get(schoolId) {
        return this.dashboard.get(schoolId);
    }
};
exports.DashboardController = DashboardController;
__decorate([
    (0, common_1.Get)(),
    (0, decorators_1.RequirePermissions)(permissions_1.P.DASHBOARD_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], DashboardController.prototype, "get", null);
exports.DashboardController = DashboardController = __decorate([
    (0, swagger_1.ApiTags)('dashboard'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('dashboard'),
    __metadata("design:paramtypes", [DashboardService])
], DashboardController);
//# sourceMappingURL=dashboard.controller.js.map