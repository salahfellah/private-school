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
exports.PortalController = exports.PortalService = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const decorators_1 = require("../../core/auth/decorators");
const permissions_1 = require("../../core/permissions");
const prisma_service_1 = require("../../core/prisma.service");
const types_1 = require("../../core/types");
const schedule_service_1 = require("../schedule/schedule.service");
const students_service_1 = require("../students/students.service");
let PortalService = class PortalService {
    constructor(prisma, students, schedule) {
        this.prisma = prisma;
        this.students = students;
        this.schedule = schedule;
    }
    async ownedStudentIds(schoolId, userId) {
        const [own, asGuardian] = await Promise.all([
            this.prisma.student.findMany({ where: { schoolId, userId, deletedAt: null }, select: { id: true } }),
            this.prisma.studentGuardian.findMany({
                where: { deletedAt: null, guardian: { userId, schoolId, deletedAt: null }, student: { schoolId, deletedAt: null } },
                select: { studentId: true },
            }),
        ]);
        return [...new Set([...own.map((s) => s.id), ...asGuardian.map((g) => g.studentId)])];
    }
    async assertOwned(schoolId, userId, studentId) {
        const ids = await this.ownedStudentIds(schoolId, userId);
        if (!ids.includes(studentId))
            throw new common_1.ForbiddenException('Accès non autorisé à cet élève.');
    }
    async me(schoolId, userId) {
        const ids = await this.ownedStudentIds(schoolId, userId);
        if (!ids.length)
            return { students: [] };
        const students = await Promise.all(ids.map((id) => this.students.getOne(schoolId, id)));
        return {
            students: students.map((s) => ({
                id: s.id, firstName: s.firstName, lastName: s.lastName, matricule: s.matricule,
                level: s.level, color: s.color, paymentStatus: s.paymentStatus,
                monthlyTotal: s.monthlyTotal, paidThisMonth: s.paidThisMonth, outstanding: s.outstanding,
                enrollments: (s.enrollments || []).filter((e) => e.status === 'ACTIVE'),
            })),
        };
    }
    async studentSchedule(schoolId, userId, studentId) {
        await this.assertOwned(schoolId, userId, studentId);
        return this.schedule.listSlots(schoolId, { studentId });
    }
    async payments(schoolId, userId, studentId, query) {
        await this.assertOwned(schoolId, userId, studentId);
        return this.students.payments(schoolId, studentId, (0, types_1.parseListQuery)(query));
    }
    async attendance(schoolId, userId, studentId, query) {
        await this.assertOwned(schoolId, userId, studentId);
        return this.students.attendance(schoolId, studentId, (0, types_1.parseListQuery)(query));
    }
};
exports.PortalService = PortalService;
exports.PortalService = PortalService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        students_service_1.StudentsService,
        schedule_service_1.ScheduleService])
], PortalService);
let PortalController = class PortalController {
    constructor(portal) {
        this.portal = portal;
    }
    me(schoolId, u) {
        return this.portal.me(schoolId, u.userId);
    }
    studentSchedule(schoolId, u, id) {
        return this.portal.studentSchedule(schoolId, u.userId, id);
    }
    payments(schoolId, u, id, q) {
        return this.portal.payments(schoolId, u.userId, id, q);
    }
    attendance(schoolId, u, id, q) {
        return this.portal.attendance(schoolId, u.userId, id, q);
    }
};
exports.PortalController = PortalController;
__decorate([
    (0, common_1.Get)('me'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.PORTAL_SELF_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "me", null);
__decorate([
    (0, common_1.Get)('students/:id/schedule'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.PORTAL_SELF_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "studentSchedule", null);
__decorate([
    (0, common_1.Get)('students/:id/payments'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.PORTAL_SELF_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __param(3, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String, Object]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "payments", null);
__decorate([
    (0, common_1.Get)('students/:id/attendance'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.PORTAL_SELF_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __param(3, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String, Object]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "attendance", null);
exports.PortalController = PortalController = __decorate([
    (0, swagger_1.ApiTags)('portal'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('portal'),
    __metadata("design:paramtypes", [PortalService])
], PortalController);
//# sourceMappingURL=portal.controller.js.map