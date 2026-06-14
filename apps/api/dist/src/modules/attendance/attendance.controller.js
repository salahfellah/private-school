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
exports.AttendanceController = exports.AttendanceService = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const client_1 = require("@prisma/client");
const audit_service_1 = require("../../core/audit.service");
const decorators_1 = require("../../core/auth/decorators");
const notify_service_1 = require("../../core/notify.service");
const permissions_1 = require("../../core/permissions");
const prisma_service_1 = require("../../core/prisma.service");
class MarkDto {
}
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], MarkDto.prototype, "studentId", void 0);
__decorate([
    (0, class_validator_1.IsIn)(['PRESENT', 'LATE', 'ABSENT', 'EXCUSED']),
    __metadata("design:type", String)
], MarkDto.prototype, "status", void 0);
class SaveSheetDto {
}
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => MarkDto),
    __metadata("design:type", Array)
], SaveSheetDto.prototype, "marks", void 0);
let AttendanceService = class AttendanceService {
    constructor(prisma, audit, notify) {
        this.prisma = prisma;
        this.audit = audit;
        this.notify = notify;
    }
    async roster(schoolId, sessionId) {
        const session = await this.prisma.classSession.findFirst({
            where: { id: sessionId, schoolId, deletedAt: null },
            include: {
                group: { include: { subject: true } },
                teacher: true,
                room: true,
                attendanceRecords: { where: { deletedAt: null } },
            },
        });
        if (!session)
            throw new common_1.NotFoundException('Séance introuvable.');
        const enrollments = await this.prisma.enrollment.findMany({
            where: { groupId: session.groupId, status: 'ACTIVE', deletedAt: null },
            include: { student: true },
            orderBy: { student: { lastName: 'asc' } },
        });
        const marks = new Map(session.attendanceRecords.map((r) => [r.studentId, r.status]));
        return {
            session: {
                id: session.id,
                date: session.date,
                startMin: session.startMin,
                endMin: session.endMin,
                groupName: session.group.name,
                subjectName: session.group.subject.name,
                subjectCode: session.group.subject.code,
                subjectColor: session.group.subject.color,
                teacherName: `${session.teacher.title || ''} ${session.teacher.lastName}`.trim(),
                roomCode: session.room.code,
            },
            roster: enrollments.map((e) => ({
                enrollmentId: e.id,
                studentId: e.student.id,
                firstName: e.student.firstName,
                lastName: e.student.lastName,
                matricule: e.student.matricule,
                color: e.student.color,
                sessionsRemaining: e.sessionsRemaining,
                mark: marks.get(e.studentId) || null,
            })),
        };
    }
    async saveSheet(schoolId, actorId, sessionId, marks) {
        const session = await this.prisma.classSession.findFirst({
            where: { id: sessionId, schoolId, deletedAt: null },
            include: { group: { include: { subject: true } } },
        });
        if (!session)
            throw new common_1.NotFoundException('Séance introuvable.');
        const exhausted = [];
        await this.prisma.$transaction(async (tx) => {
            for (const m of marks) {
                const enrollment = await tx.enrollment.findFirst({
                    where: { studentId: m.studentId, groupId: session.groupId, status: 'ACTIVE', deletedAt: null },
                });
                if (!enrollment)
                    continue;
                const existing = await tx.attendanceRecord.findUnique({
                    where: { sessionId_studentId: { sessionId, studentId: m.studentId } },
                });
                const consumes = m.status === 'PRESENT' || m.status === 'LATE';
                if (existing) {
                    const wasConsuming = existing.creditConsumed;
                    await tx.attendanceRecord.update({
                        where: { id: existing.id },
                        data: { status: m.status, creditConsumed: consumes, markedById: actorId, updatedBy: actorId },
                    });
                    if (consumes && !wasConsuming) {
                        await tx.enrollment.update({
                            where: { id: enrollment.id },
                            data: { sessionsRemaining: { decrement: 1 } },
                        });
                    }
                    else if (!consumes && wasConsuming) {
                        await tx.enrollment.update({
                            where: { id: enrollment.id },
                            data: { sessionsRemaining: { increment: 1 } },
                        });
                    }
                }
                else {
                    await tx.attendanceRecord.create({
                        data: {
                            schoolId, sessionId, studentId: m.studentId, enrollmentId: enrollment.id,
                            status: m.status, creditConsumed: consumes, markedById: actorId, createdBy: actorId,
                        },
                    });
                    if (consumes) {
                        await tx.enrollment.update({
                            where: { id: enrollment.id },
                            data: { sessionsRemaining: { decrement: 1 } },
                        });
                    }
                }
                const after = await tx.enrollment.findUnique({ where: { id: enrollment.id } });
                if (after && after.sessionsRemaining <= 0)
                    exhausted.push(m.studentId);
            }
            const records = await tx.attendanceRecord.findMany({ where: { sessionId, deletedAt: null } });
            const present = records.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
            await tx.classSession.update({
                where: { id: sessionId },
                data: { presentCount: present, totalCount: records.length, status: 'DONE', updatedBy: actorId },
            });
        });
        const presentCount = marks.filter((m) => m.status === 'PRESENT' || m.status === 'LATE').length;
        this.audit.log({
            schoolId, actorId, action: 'attendance.save', entityType: 'ClassSession',
            entityId: sessionId, after: { marks: marks.length, present: presentCount },
        });
        this.notify.emit({
            schoolId, type: 'attendance.saved', tone: 'SUCCESS', icon: 'check-circle',
            title: 'Présence enregistrée',
            body: `${session.group.subject.name} ${session.group.name} — ${presentCount}/${marks.length} présents`,
            entityType: 'ClassSession', entityId: sessionId,
        });
        if (exhausted.length > 0) {
            const students = await this.prisma.student.findMany({ where: { id: { in: exhausted } } });
            this.notify.emit({
                schoolId, type: 'credits.exhausted', tone: 'DANGER', icon: 'alert-circle',
                title: `${exhausted.length} élève(s) à relancer`,
                body: `Séances épuisées en ${session.group.subject.name} ${session.group.name} : ${students.map((s) => `${s.firstName} ${s.lastName}`).slice(0, 3).join(', ')}`,
            });
        }
        return this.roster(schoolId, sessionId);
    }
};
exports.AttendanceService = AttendanceService;
exports.AttendanceService = AttendanceService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService,
        notify_service_1.NotifyService])
], AttendanceService);
let AttendanceController = class AttendanceController {
    constructor(attendance) {
        this.attendance = attendance;
    }
    roster(schoolId, id) {
        return this.attendance.roster(schoolId, id);
    }
    save(schoolId, u, id, dto) {
        return this.attendance.saveSheet(schoolId, u.userId, id, dto.marks);
    }
};
exports.AttendanceController = AttendanceController;
__decorate([
    (0, common_1.Get)('sessions/:id'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.ATTENDANCE_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "roster", null);
__decorate([
    (0, common_1.Put)('sessions/:id'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.ATTENDANCE_MARK),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String, SaveSheetDto]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "save", null);
exports.AttendanceController = AttendanceController = __decorate([
    (0, swagger_1.ApiTags)('attendance'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('attendance'),
    __metadata("design:paramtypes", [AttendanceService])
], AttendanceController);
//# sourceMappingURL=attendance.controller.js.map