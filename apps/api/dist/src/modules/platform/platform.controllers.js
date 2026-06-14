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
exports.AuditController = exports.NotificationSettingsController = exports.SchoolsController = exports.SearchController = exports.NotificationsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const decorators_1 = require("../../core/auth/decorators");
const audit_service_1 = require("../../core/audit.service");
const permissions_1 = require("../../core/permissions");
const prisma_service_1 = require("../../core/prisma.service");
const types_1 = require("../../core/types");
let NotificationsController = class NotificationsController {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(schoolId, u, unread) {
        const where = {
            schoolId, deletedAt: null,
            OR: [{ userId: null }, { userId: u.userId }],
        };
        if (unread === 'true')
            where.readAt = null;
        const rows = await this.prisma.notification.findMany({
            where, orderBy: { createdAt: 'desc' }, take: 30,
        });
        const unreadCount = await this.prisma.notification.count({
            where: { schoolId, deletedAt: null, readAt: null, OR: [{ userId: null }, { userId: u.userId }] },
        });
        return { items: rows, unreadCount };
    }
    async read(schoolId, id) {
        await this.prisma.notification.updateMany({
            where: { id, schoolId },
            data: { readAt: new Date() },
        });
        return { ok: true };
    }
    async readAll(schoolId, u) {
        await this.prisma.notification.updateMany({
            where: { schoolId, readAt: null, OR: [{ userId: null }, { userId: u.userId }] },
            data: { readAt: new Date() },
        });
        return { ok: true };
    }
};
exports.NotificationsController = NotificationsController;
__decorate([
    (0, common_1.Get)(),
    (0, decorators_1.RequirePermissions)(permissions_1.P.NOTIFICATIONS_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Query)('unread')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String]),
    __metadata("design:returntype", Promise)
], NotificationsController.prototype, "list", null);
__decorate([
    (0, common_1.Patch)(':id/read'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.NOTIFICATIONS_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], NotificationsController.prototype, "read", null);
__decorate([
    (0, common_1.Post)('read-all'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.NOTIFICATIONS_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], NotificationsController.prototype, "readAll", null);
exports.NotificationsController = NotificationsController = __decorate([
    (0, swagger_1.ApiTags)('notifications'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('notifications'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], NotificationsController);
let SearchController = class SearchController {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async search(schoolId, q) {
        const query = (q || '').trim();
        if (!query)
            return { students: [], teachers: [], subjects: [] };
        const contains = { contains: query, mode: 'insensitive' };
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
};
exports.SearchController = SearchController;
__decorate([
    (0, common_1.Get)(),
    (0, decorators_1.RequirePermissions)(permissions_1.P.SEARCH_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Query)('q')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], SearchController.prototype, "search", null);
exports.SearchController = SearchController = __decorate([
    (0, swagger_1.ApiTags)('search'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('search'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], SearchController);
class SchoolPatchDto {
}
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SchoolPatchDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SchoolPatchDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SchoolPatchDto.prototype, "phone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SchoolPatchDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SchoolPatchDto.prototype, "address", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SchoolPatchDto.prototype, "wilaya", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SchoolPatchDto.prototype, "currency", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SchoolPatchDto.prototype, "locale", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SchoolPatchDto.prototype, "dateFormat", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(6),
    __metadata("design:type", Number)
], SchoolPatchDto.prototype, "firstDayOfWeek", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], SchoolPatchDto.prototype, "payrollCoefficient", void 0);
let SchoolsController = class SchoolsController {
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    async current(schoolId) {
        const school = await this.prisma.school.findFirst({ where: { id: schoolId, deletedAt: null } });
        if (!school)
            throw new common_1.NotFoundException('Établissement introuvable.');
        return { ...school, payrollCoefficient: Number(school.payrollCoefficient) };
    }
    async update(schoolId, u, dto) {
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
};
exports.SchoolsController = SchoolsController;
__decorate([
    (0, common_1.Get)('current'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.SETTINGS_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], SchoolsController.prototype, "current", null);
__decorate([
    (0, common_1.Patch)('current'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.SETTINGS_UPDATE),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, SchoolPatchDto]),
    __metadata("design:returntype", Promise)
], SchoolsController.prototype, "update", null);
exports.SchoolsController = SchoolsController = __decorate([
    (0, swagger_1.ApiTags)('schools'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('schools'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService, audit_service_1.AuditService])
], SchoolsController);
class NotifPrefsDto {
}
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], NotifPrefsDto.prototype, "general", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], NotifPrefsDto.prototype, "attendanceAlerts", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], NotifPrefsDto.prototype, "paymentReminders", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], NotifPrefsDto.prototype, "weeklyReport", void 0);
let NotificationSettingsController = class NotificationSettingsController {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async get(schoolId, u) {
        const row = await this.prisma.userNotificationSetting.findUnique({
            where: { userId_schoolId: { userId: u.userId, schoolId } },
        });
        return row || { general: true, attendanceAlerts: true, paymentReminders: true, weeklyReport: false };
    }
    async put(schoolId, u, dto) {
        return this.prisma.userNotificationSetting.upsert({
            where: { userId_schoolId: { userId: u.userId, schoolId } },
            update: dto,
            create: { userId: u.userId, schoolId, ...dto },
        });
    }
};
exports.NotificationSettingsController = NotificationSettingsController;
__decorate([
    (0, common_1.Get)(),
    (0, decorators_1.RequirePermissions)(permissions_1.P.NOTIFICATIONS_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], NotificationSettingsController.prototype, "get", null);
__decorate([
    (0, common_1.Put)(),
    (0, decorators_1.RequirePermissions)(permissions_1.P.NOTIFICATIONS_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, NotifPrefsDto]),
    __metadata("design:returntype", Promise)
], NotificationSettingsController.prototype, "put", null);
exports.NotificationSettingsController = NotificationSettingsController = __decorate([
    (0, swagger_1.ApiTags)('notifications'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('notification-settings'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], NotificationSettingsController);
let _noop = class _noop {
};
_noop = __decorate([
    (0, common_1.Injectable)()
], _noop);
let AuditController = class AuditController {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(schoolId, query) {
        const q = (0, types_1.parseListQuery)(query);
        const where = { schoolId, deletedAt: null };
        if (query.entityType)
            where.entityType = query.entityType;
        if (query.action)
            where.action = { contains: query.action };
        const [total, rows] = await Promise.all([
            this.prisma.auditLog.count({ where }),
            this.prisma.auditLog.findMany({
                where, orderBy: { createdAt: 'desc' }, skip: q.skip, take: q.limit,
            }),
        ]);
        const actorIds = [...new Set(rows.map((r) => r.actorId).filter(Boolean))];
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
            meta: (0, types_1.listMeta)(q.page, q.limit, total),
        };
    }
};
exports.AuditController = AuditController;
__decorate([
    (0, common_1.Get)(),
    (0, decorators_1.RequirePermissions)(permissions_1.P.AUDIT_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], AuditController.prototype, "list", null);
exports.AuditController = AuditController = __decorate([
    (0, swagger_1.ApiTags)('audit'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('audit-logs'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AuditController);
//# sourceMappingURL=platform.controllers.js.map