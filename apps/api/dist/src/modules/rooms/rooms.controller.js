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
exports.RoomsController = exports.RoomsService = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const audit_service_1 = require("../../core/audit.service");
const decorators_1 = require("../../core/auth/decorators");
const permissions_1 = require("../../core/permissions");
const prisma_service_1 = require("../../core/prisma.service");
const ROOM_TYPES = ['CLASSROOM', 'LAB', 'COMPUTER_LAB', 'GYM', 'OTHER'];
const ROOM_STATUSES = ['AVAILABLE', 'OCCUPIED', 'MAINTENANCE'];
class RoomDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(1),
    __metadata("design:type", String)
], RoomDto.prototype, "code", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], RoomDto.prototype, "capacity", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(ROOM_TYPES),
    __metadata("design:type", Object)
], RoomDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(ROOM_STATUSES),
    __metadata("design:type", Object)
], RoomDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], RoomDto.prototype, "equipment", void 0);
class RoomPatchDto {
}
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RoomPatchDto.prototype, "code", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], RoomPatchDto.prototype, "capacity", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(ROOM_TYPES),
    __metadata("design:type", Object)
], RoomPatchDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(ROOM_STATUSES),
    __metadata("design:type", Object)
], RoomPatchDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], RoomPatchDto.prototype, "equipment", void 0);
let RoomsService = class RoomsService {
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    list(schoolId) {
        return this.prisma.room.findMany({
            where: { schoolId, deletedAt: null },
            orderBy: { code: 'asc' },
        });
    }
    async create(schoolId, actorId, dto) {
        const dup = await this.prisma.room.findFirst({ where: { schoolId, code: dto.code, deletedAt: null } });
        if (dup)
            throw new common_1.ConflictException('Ce code de salle existe déjà.');
        const r = await this.prisma.room.create({
            data: { schoolId, ...dto, equipment: dto.equipment || [], createdBy: actorId },
        });
        this.audit.log({ schoolId, actorId, action: 'room.create', entityType: 'Room', entityId: r.id, after: dto });
        return r;
    }
    async update(schoolId, actorId, id, dto) {
        const before = await this.prisma.room.findFirst({ where: { id, schoolId, deletedAt: null } });
        if (!before)
            throw new common_1.NotFoundException('Salle introuvable.');
        const r = await this.prisma.room.update({ where: { id }, data: { ...dto, updatedBy: actorId } });
        this.audit.log({ schoolId, actorId, action: 'room.update', entityType: 'Room', entityId: id, before, after: dto });
        return r;
    }
    async remove(schoolId, actorId, id) {
        const room = await this.prisma.room.findFirst({ where: { id, schoolId, deletedAt: null } });
        if (!room)
            throw new common_1.NotFoundException('Salle introuvable.');
        const slots = await this.prisma.scheduleSlot.count({ where: { roomId: id, deletedAt: null } });
        if (slots > 0) {
            throw new common_1.ConflictException(`${slots} séance(s) se déroulent dans cette salle. Réaffectez-les d'abord.`);
        }
        await this.prisma.room.update({ where: { id }, data: { deletedAt: new Date(), updatedBy: actorId } });
        this.audit.log({ schoolId, actorId, action: 'room.delete', entityType: 'Room', entityId: id });
        return { ok: true };
    }
};
exports.RoomsService = RoomsService;
exports.RoomsService = RoomsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService, audit_service_1.AuditService])
], RoomsService);
let RoomsController = class RoomsController {
    constructor(rooms) {
        this.rooms = rooms;
    }
    list(schoolId) {
        return this.rooms.list(schoolId);
    }
    create(schoolId, u, dto) {
        return this.rooms.create(schoolId, u.userId, dto);
    }
    update(schoolId, u, id, dto) {
        return this.rooms.update(schoolId, u.userId, id, dto);
    }
    remove(schoolId, u, id) {
        return this.rooms.remove(schoolId, u.userId, id);
    }
};
exports.RoomsController = RoomsController;
__decorate([
    (0, common_1.Get)(),
    (0, decorators_1.RequirePermissions)(permissions_1.P.ROOMS_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "list", null);
__decorate([
    (0, common_1.Post)(),
    (0, decorators_1.RequirePermissions)(permissions_1.P.ROOMS_CREATE),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, RoomDto]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.ROOMS_UPDATE),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String, RoomPatchDto]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.ROOMS_DELETE),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "remove", null);
exports.RoomsController = RoomsController = __decorate([
    (0, swagger_1.ApiTags)('rooms'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('rooms'),
    __metadata("design:paramtypes", [RoomsService])
], RoomsController);
//# sourceMappingURL=rooms.controller.js.map