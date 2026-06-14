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
exports.ScheduleController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const decorators_1 = require("../../core/auth/decorators");
const permissions_1 = require("../../core/permissions");
const schedule_service_1 = require("./schedule.service");
class SlotDto {
}
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SlotDto.prototype, "groupId", void 0);
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SlotDto.prototype, "teacherId", void 0);
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SlotDto.prototype, "roomId", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(6),
    __metadata("design:type", Number)
], SlotDto.prototype, "dayOfWeek", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(1439),
    __metadata("design:type", Number)
], SlotDto.prototype, "startMin", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(1440),
    __metadata("design:type", Number)
], SlotDto.prototype, "endMin", void 0);
class SlotPatchDto {
}
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SlotPatchDto.prototype, "groupId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SlotPatchDto.prototype, "teacherId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SlotPatchDto.prototype, "roomId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(6),
    __metadata("design:type", Number)
], SlotPatchDto.prototype, "dayOfWeek", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(1439),
    __metadata("design:type", Number)
], SlotPatchDto.prototype, "startMin", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(1440),
    __metadata("design:type", Number)
], SlotPatchDto.prototype, "endMin", void 0);
let ScheduleController = class ScheduleController {
    constructor(schedule) {
        this.schedule = schedule;
    }
    listSlots(schoolId, q) {
        return this.schedule.listSlots(schoolId, {
            subjectId: q.subjectId,
            groupId: q.groupId,
            teacherId: q.teacherId,
            roomId: q.roomId,
            studentId: q.studentId,
        });
    }
    createSlot(schoolId, u, dto) {
        return this.schedule.createSlot(schoolId, u.userId, dto);
    }
    updateSlot(schoolId, u, id, dto) {
        return this.schedule.updateSlot(schoolId, u.userId, id, dto);
    }
    deleteSlot(schoolId, u, id) {
        return this.schedule.deleteSlot(schoolId, u.userId, id);
    }
    conflicts(schoolId) {
        return this.schedule.listConflicts(schoolId);
    }
    sessions(schoolId, date) {
        return this.schedule.sessionsForDate(schoolId, date);
    }
};
exports.ScheduleController = ScheduleController;
__decorate([
    (0, common_1.Get)('slots'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.SCHEDULE_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ScheduleController.prototype, "listSlots", null);
__decorate([
    (0, common_1.Post)('slots'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.SCHEDULE_CREATE),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, SlotDto]),
    __metadata("design:returntype", void 0)
], ScheduleController.prototype, "createSlot", null);
__decorate([
    (0, common_1.Patch)('slots/:id'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.SCHEDULE_UPDATE),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String, SlotPatchDto]),
    __metadata("design:returntype", void 0)
], ScheduleController.prototype, "updateSlot", null);
__decorate([
    (0, common_1.Delete)('slots/:id'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.SCHEDULE_DELETE),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String]),
    __metadata("design:returntype", void 0)
], ScheduleController.prototype, "deleteSlot", null);
__decorate([
    (0, common_1.Get)('conflicts'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.SCHEDULE_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ScheduleController.prototype, "conflicts", null);
__decorate([
    (0, common_1.Get)('sessions'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.SCHEDULE_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Query)('date')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], ScheduleController.prototype, "sessions", null);
exports.ScheduleController = ScheduleController = __decorate([
    (0, swagger_1.ApiTags)('schedule'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('schedule'),
    __metadata("design:paramtypes", [schedule_service_1.ScheduleService])
], ScheduleController);
//# sourceMappingURL=schedule.controller.js.map