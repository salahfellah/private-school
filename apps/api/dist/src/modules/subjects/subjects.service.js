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
Object.defineProperty(exports, "__esModule", { value: true });
exports.SubjectsService = void 0;
const common_1 = require("@nestjs/common");
const audit_service_1 = require("../../core/audit.service");
const prisma_service_1 = require("../../core/prisma.service");
let SubjectsService = class SubjectsService {
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    async list(schoolId) {
        const subjects = await this.prisma.subject.findMany({
            where: { schoolId, deletedAt: null },
            orderBy: { name: 'asc' },
            include: {
                headTeacher: true,
                groups: {
                    where: { deletedAt: null },
                    orderBy: { name: 'asc' },
                    include: {
                        defaultRoom: true,
                        enrollments: {
                            where: { status: 'ACTIVE', deletedAt: null },
                            include: { student: true },
                        },
                    },
                },
            },
        });
        return subjects.map((s) => ({
            id: s.id,
            name: s.name,
            code: s.code,
            color: s.color,
            icon: s.icon,
            monthlyFee: Number(s.monthlyFee),
            levelLabel: s.levelLabel,
            headTeacherId: s.headTeacherId,
            headTeacherName: s.headTeacher ? `${s.headTeacher.title || ''} ${s.headTeacher.lastName}`.trim() : null,
            studentCount: new Set(s.groups.flatMap((g) => g.enrollments.map((e) => e.studentId))).size,
            groups: s.groups.map((g) => ({
                id: g.id,
                name: g.name,
                sessionsPerWeek: g.sessionsPerWeek,
                capacity: g.capacity,
                monthlyFee: Number(g.monthlyFee ?? s.monthlyFee),
                roomCode: g.defaultRoom?.code || null,
                defaultRoomId: g.defaultRoomId,
                studentCount: g.enrollments.length,
                students: g.enrollments.slice(0, 4).map((e) => ({
                    id: e.student.id,
                    name: `${e.student.firstName} ${e.student.lastName}`,
                    color: e.student.color,
                })),
            })),
        }));
    }
    async createSubject(schoolId, actorId, dto) {
        const dup = await this.prisma.subject.findFirst({
            where: { schoolId, code: dto.code.toUpperCase(), deletedAt: null },
        });
        if (dup)
            throw new common_1.ConflictException('Ce code de matière existe déjà.');
        const s = await this.prisma.subject.create({
            data: {
                schoolId,
                name: dto.name,
                code: dto.code.toUpperCase(),
                color: dto.color || '#6366f1',
                icon: dto.icon,
                monthlyFee: dto.monthlyFee,
                levelLabel: dto.levelLabel,
                headTeacherId: dto.headTeacherId,
                createdBy: actorId,
            },
        });
        this.audit.log({ schoolId, actorId, action: 'subject.create', entityType: 'Subject', entityId: s.id, after: dto });
        return s;
    }
    async updateSubject(schoolId, actorId, id, dto) {
        const before = await this.prisma.subject.findFirst({ where: { id, schoolId, deletedAt: null } });
        if (!before)
            throw new common_1.NotFoundException('Matière introuvable.');
        const s = await this.prisma.subject.update({
            where: { id },
            data: {
                name: dto.name,
                code: dto.code?.toUpperCase(),
                color: dto.color,
                monthlyFee: dto.monthlyFee,
                levelLabel: dto.levelLabel,
                headTeacherId: dto.headTeacherId,
                updatedBy: actorId,
            },
        });
        this.audit.log({ schoolId, actorId, action: 'subject.update', entityType: 'Subject', entityId: id, before, after: dto });
        return s;
    }
    async deleteSubject(schoolId, actorId, id) {
        const subject = await this.prisma.subject.findFirst({
            where: { id, schoolId, deletedAt: null },
            include: { groups: { where: { deletedAt: null } } },
        });
        if (!subject)
            throw new common_1.NotFoundException('Matière introuvable.');
        await this.prisma.$transaction(async (tx) => {
            const groupIds = subject.groups.map((g) => g.id);
            await tx.enrollment.updateMany({
                where: { groupId: { in: groupIds }, status: 'ACTIVE', deletedAt: null },
                data: { status: 'WITHDRAWN', withdrawnAt: new Date(), updatedBy: actorId },
            });
            await tx.scheduleSlot.updateMany({
                where: { groupId: { in: groupIds }, deletedAt: null },
                data: { deletedAt: new Date(), updatedBy: actorId },
            });
            await tx.group.updateMany({
                where: { id: { in: groupIds } },
                data: { deletedAt: new Date(), updatedBy: actorId },
            });
            await tx.subject.update({ where: { id }, data: { deletedAt: new Date(), updatedBy: actorId } });
        });
        this.audit.log({ schoolId, actorId, action: 'subject.delete', entityType: 'Subject', entityId: id, before: subject });
        return { ok: true };
    }
    async createGroup(schoolId, actorId, subjectId, dto) {
        const subject = await this.prisma.subject.findFirst({ where: { id: subjectId, schoolId, deletedAt: null } });
        if (!subject)
            throw new common_1.NotFoundException('Matière introuvable.');
        const dup = await this.prisma.group.findFirst({ where: { subjectId, name: dto.name, deletedAt: null } });
        if (dup)
            throw new common_1.ConflictException('Ce nom de groupe existe déjà pour cette matière.');
        const g = await this.prisma.group.create({
            data: {
                schoolId,
                subjectId,
                name: dto.name,
                sessionsPerWeek: dto.sessionsPerWeek ?? 2,
                capacity: dto.capacity,
                monthlyFee: dto.monthlyFee,
                defaultRoomId: dto.defaultRoomId,
                createdBy: actorId,
            },
        });
        this.audit.log({ schoolId, actorId, action: 'group.create', entityType: 'Group', entityId: g.id, after: dto });
        return g;
    }
    async updateGroup(schoolId, actorId, id, dto) {
        const before = await this.prisma.group.findFirst({ where: { id, schoolId, deletedAt: null } });
        if (!before)
            throw new common_1.NotFoundException('Groupe introuvable.');
        const g = await this.prisma.group.update({
            where: { id },
            data: {
                name: dto.name,
                sessionsPerWeek: dto.sessionsPerWeek,
                capacity: dto.capacity,
                monthlyFee: dto.monthlyFee,
                defaultRoomId: dto.defaultRoomId,
                updatedBy: actorId,
            },
        });
        this.audit.log({ schoolId, actorId, action: 'group.update', entityType: 'Group', entityId: id, before, after: dto });
        return g;
    }
    async deleteGroup(schoolId, actorId, id) {
        const group = await this.prisma.group.findFirst({ where: { id, schoolId, deletedAt: null } });
        if (!group)
            throw new common_1.NotFoundException('Groupe introuvable.');
        await this.prisma.$transaction(async (tx) => {
            await tx.enrollment.updateMany({
                where: { groupId: id, status: 'ACTIVE', deletedAt: null },
                data: { status: 'WITHDRAWN', withdrawnAt: new Date(), updatedBy: actorId },
            });
            await tx.scheduleSlot.updateMany({
                where: { groupId: id, deletedAt: null },
                data: { deletedAt: new Date(), updatedBy: actorId },
            });
            await tx.group.update({ where: { id }, data: { deletedAt: new Date(), updatedBy: actorId } });
        });
        this.audit.log({ schoolId, actorId, action: 'group.delete', entityType: 'Group', entityId: id, before: group });
        return { ok: true };
    }
    async roster(schoolId, groupId) {
        const enrollments = await this.prisma.enrollment.findMany({
            where: { groupId, schoolId, status: 'ACTIVE', deletedAt: null },
            include: { student: true },
            orderBy: { student: { lastName: 'asc' } },
        });
        return enrollments.map((e) => ({
            enrollmentId: e.id,
            studentId: e.student.id,
            firstName: e.student.firstName,
            lastName: e.student.lastName,
            matricule: e.student.matricule,
            color: e.student.color,
            sessionsRemaining: e.sessionsRemaining,
            paymentStatus: e.student.paymentStatus,
        }));
    }
};
exports.SubjectsService = SubjectsService;
exports.SubjectsService = SubjectsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], SubjectsService);
//# sourceMappingURL=subjects.service.js.map