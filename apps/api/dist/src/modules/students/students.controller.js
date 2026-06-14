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
exports.StudentsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const decorators_1 = require("../../core/auth/decorators");
const csv_1 = require("../../core/csv");
const permissions_1 = require("../../core/permissions");
const types_1 = require("../../core/types");
const students_service_1 = require("./students.service");
class CreateStudentDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(1),
    __metadata("design:type", String)
], CreateStudentDto.prototype, "firstName", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(1),
    __metadata("design:type", String)
], CreateStudentDto.prototype, "lastName", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateStudentDto.prototype, "level", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)(),
    __metadata("design:type", String)
], CreateStudentDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateStudentDto.prototype, "phone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateStudentDto.prototype, "parentPhone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsUUID)('4', { each: true }),
    __metadata("design:type", Array)
], CreateStudentDto.prototype, "groupIds", void 0);
class UpdateStudentDto {
}
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateStudentDto.prototype, "firstName", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateStudentDto.prototype, "lastName", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateStudentDto.prototype, "level", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)(),
    __metadata("design:type", String)
], UpdateStudentDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateStudentDto.prototype, "phone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateStudentDto.prototype, "parentPhone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsUUID)('4', { each: true }),
    __metadata("design:type", Array)
], UpdateStudentDto.prototype, "groupIds", void 0);
class BulkRemindDto {
}
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayNotEmpty)(),
    (0, class_validator_1.IsUUID)('4', { each: true }),
    __metadata("design:type", Array)
], BulkRemindDto.prototype, "studentIds", void 0);
let StudentsController = class StudentsController {
    constructor(students) {
        this.students = students;
    }
    list(schoolId, query) {
        return this.students.list(schoolId, (0, types_1.parseListQuery)(query, 'name:asc'), {
            level: query.level,
            paymentStatus: query.paymentStatus,
            view: query.view,
        });
    }
    create(schoolId, user, dto) {
        return this.students.create(schoolId, user.userId, dto);
    }
    async export(schoolId, query, _res) {
        const rows = await this.students.exportCsv(schoolId, { level: query.level, paymentStatus: query.paymentStatus, view: query.view });
        return (0, csv_1.toCsv)(rows, [
            { key: 'matricule', label: 'Matricule' }, { key: 'lastName', label: 'Nom' }, { key: 'firstName', label: 'Prénom' },
            { key: 'level', label: 'Niveau' }, { key: 'phone', label: 'Téléphone' }, { key: 'parentPhone', label: 'Tél. parent' },
            { key: 'email', label: 'E-mail' }, { key: 'groups', label: 'Groupes' }, { key: 'monthlyTotal', label: 'Mensualité' },
            { key: 'paidThisMonth', label: 'Payé ce mois' }, { key: 'outstanding', label: 'Impayé' }, { key: 'paymentStatus', label: 'Statut' },
        ]);
    }
    bulkRemind(schoolId, user, dto) {
        return this.students.remind(schoolId, user.userId, dto.studentIds);
    }
    getOne(schoolId, id) {
        return this.students.getOne(schoolId, id);
    }
    update(schoolId, user, id, dto) {
        return this.students.update(schoolId, user.userId, id, dto);
    }
    remove(schoolId, user, id) {
        return this.students.remove(schoolId, user.userId, id);
    }
    payments(schoolId, id, query) {
        return this.students.payments(schoolId, id, (0, types_1.parseListQuery)(query));
    }
    attendance(schoolId, id, query) {
        return this.students.attendance(schoolId, id, (0, types_1.parseListQuery)(query));
    }
    timeline(schoolId, id) {
        return this.students.timeline(schoolId, id);
    }
    remind(schoolId, user, id) {
        return this.students.remind(schoolId, user.userId, [id]);
    }
};
exports.StudentsController = StudentsController;
__decorate([
    (0, common_1.Get)(),
    (0, decorators_1.RequirePermissions)(permissions_1.P.STUDENTS_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], StudentsController.prototype, "list", null);
__decorate([
    (0, common_1.Post)(),
    (0, decorators_1.RequirePermissions)(permissions_1.P.STUDENTS_CREATE),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, CreateStudentDto]),
    __metadata("design:returntype", void 0)
], StudentsController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('export'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.STUDENTS_EXPORT),
    (0, common_1.Header)('Content-Type', 'text/csv; charset=utf-8'),
    (0, common_1.Header)('Content-Disposition', 'attachment; filename="eleves.csv"'),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], StudentsController.prototype, "export", null);
__decorate([
    (0, common_1.Post)('bulk/reminders'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.STUDENTS_REMIND),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, BulkRemindDto]),
    __metadata("design:returntype", void 0)
], StudentsController.prototype, "bulkRemind", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.STUDENTS_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], StudentsController.prototype, "getOne", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.STUDENTS_UPDATE),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String, UpdateStudentDto]),
    __metadata("design:returntype", void 0)
], StudentsController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.STUDENTS_DELETE),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String]),
    __metadata("design:returntype", void 0)
], StudentsController.prototype, "remove", null);
__decorate([
    (0, common_1.Get)(':id/payments'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.STUDENTS_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], StudentsController.prototype, "payments", null);
__decorate([
    (0, common_1.Get)(':id/attendance'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.STUDENTS_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], StudentsController.prototype, "attendance", null);
__decorate([
    (0, common_1.Get)(':id/timeline'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.STUDENTS_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], StudentsController.prototype, "timeline", null);
__decorate([
    (0, common_1.Post)(':id/reminders'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.STUDENTS_REMIND),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String]),
    __metadata("design:returntype", void 0)
], StudentsController.prototype, "remind", null);
exports.StudentsController = StudentsController = __decorate([
    (0, swagger_1.ApiTags)('students'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('students'),
    __metadata("design:paramtypes", [students_service_1.StudentsService])
], StudentsController);
//# sourceMappingURL=students.controller.js.map