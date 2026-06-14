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
exports.TeachersController = exports.TeachersService = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const audit_service_1 = require("../../core/audit.service");
const decorators_1 = require("../../core/auth/decorators");
const permissions_1 = require("../../core/permissions");
const prisma_service_1 = require("../../core/prisma.service");
class TeacherDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(1),
    __metadata("design:type", String)
], TeacherDto.prototype, "firstName", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(1),
    __metadata("design:type", String)
], TeacherDto.prototype, "lastName", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], TeacherDto.prototype, "title", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], TeacherDto.prototype, "specialty", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], TeacherDto.prototype, "ratePerSession", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], TeacherDto.prototype, "revenueSharePct", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['AVAILABLE', 'BUSY', 'ON_LEAVE']),
    __metadata("design:type", String)
], TeacherDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], TeacherDto.prototype, "phone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)(),
    __metadata("design:type", String)
], TeacherDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], TeacherDto.prototype, "color", void 0);
class TeacherPatchDto extends TeacherDto {
}
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], TeacherPatchDto.prototype, "firstName", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], TeacherPatchDto.prototype, "lastName", void 0);
let TeachersService = class TeachersService {
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    async list(schoolId, search) {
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
    async create(schoolId, actorId, dto) {
        const t = await this.prisma.teacher.create({
            data: { schoolId, ...dto, ratePerSession: dto.ratePerSession ?? 0, createdBy: actorId },
        });
        this.audit.log({ schoolId, actorId, action: 'teacher.create', entityType: 'Teacher', entityId: t.id, after: dto });
        return t;
    }
    async update(schoolId, actorId, id, dto) {
        const before = await this.prisma.teacher.findFirst({ where: { id, schoolId, deletedAt: null } });
        if (!before)
            throw new common_1.NotFoundException('Enseignant introuvable.');
        const t = await this.prisma.teacher.update({ where: { id }, data: { ...dto, updatedBy: actorId } });
        this.audit.log({ schoolId, actorId, action: 'teacher.update', entityType: 'Teacher', entityId: id, before, after: dto });
        return t;
    }
    async remove(schoolId, actorId, id) {
        const teacher = await this.prisma.teacher.findFirst({
            where: { id, schoolId, deletedAt: null },
            include: { subjects: { where: { deletedAt: null } } },
        });
        if (!teacher)
            throw new common_1.NotFoundException('Enseignant introuvable.');
        if (teacher.subjects.length > 0) {
            throw new common_1.ConflictException(`Cet enseignant est titulaire de ${teacher.subjects.length} matière(s). Réassignez-les d'abord.`);
        }
        await this.prisma.teacher.update({ where: { id }, data: { deletedAt: new Date(), updatedBy: actorId } });
        this.audit.log({ schoolId, actorId, action: 'teacher.delete', entityType: 'Teacher', entityId: id });
        return { ok: true };
    }
    async schedule(schoolId, id) {
        return this.prisma.scheduleSlot.findMany({
            where: { schoolId, teacherId: id, deletedAt: null },
            include: { group: { include: { subject: true } }, room: true },
            orderBy: [{ dayOfWeek: 'asc' }, { startMin: 'asc' }],
        });
    }
};
exports.TeachersService = TeachersService;
exports.TeachersService = TeachersService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService, audit_service_1.AuditService])
], TeachersService);
let TeachersController = class TeachersController {
    constructor(teachers) {
        this.teachers = teachers;
    }
    list(schoolId, search) {
        return this.teachers.list(schoolId, search);
    }
    create(schoolId, u, dto) {
        return this.teachers.create(schoolId, u.userId, dto);
    }
    update(schoolId, u, id, dto) {
        return this.teachers.update(schoolId, u.userId, id, dto);
    }
    remove(schoolId, u, id) {
        return this.teachers.remove(schoolId, u.userId, id);
    }
    schedule(schoolId, id) {
        return this.teachers.schedule(schoolId, id);
    }
};
exports.TeachersController = TeachersController;
__decorate([
    (0, common_1.Get)(),
    (0, decorators_1.RequirePermissions)(permissions_1.P.TEACHERS_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Query)('search')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], TeachersController.prototype, "list", null);
__decorate([
    (0, common_1.Post)(),
    (0, decorators_1.RequirePermissions)(permissions_1.P.TEACHERS_CREATE),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, TeacherDto]),
    __metadata("design:returntype", void 0)
], TeachersController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.TEACHERS_UPDATE),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String, TeacherPatchDto]),
    __metadata("design:returntype", void 0)
], TeachersController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.TEACHERS_DELETE),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String]),
    __metadata("design:returntype", void 0)
], TeachersController.prototype, "remove", null);
__decorate([
    (0, common_1.Get)(':id/schedule'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.SCHEDULE_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], TeachersController.prototype, "schedule", null);
exports.TeachersController = TeachersController = __decorate([
    (0, swagger_1.ApiTags)('teachers'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('teachers'),
    __metadata("design:paramtypes", [TeachersService])
], TeachersController);
//# sourceMappingURL=teachers.controller.js.map