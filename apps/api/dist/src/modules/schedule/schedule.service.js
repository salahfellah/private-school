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
exports.ScheduleService = void 0;
exports.findConflicts = findConflicts;
const common_1 = require("@nestjs/common");
const audit_service_1 = require("../../core/audit.service");
const notify_service_1 = require("../../core/notify.service");
const prisma_service_1 = require("../../core/prisma.service");
function findConflicts(slots) {
    const conflicts = new Map();
    for (let i = 0; i < slots.length; i++) {
        for (let j = i + 1; j < slots.length; j++) {
            const a = slots[i];
            const b = slots[j];
            if (a.dayOfWeek !== b.dayOfWeek)
                continue;
            const overlap = a.startMin < b.endMin && b.startMin < a.endMin;
            if (overlap && (a.roomId === b.roomId || a.teacherId === b.teacherId)) {
                conflicts.set(a.id, [...(conflicts.get(a.id) || []), b.id]);
                conflicts.set(b.id, [...(conflicts.get(b.id) || []), a.id]);
            }
        }
    }
    return conflicts;
}
const fmtHour = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
let ScheduleService = class ScheduleService {
    constructor(prisma, audit, notify) {
        this.prisma = prisma;
        this.audit = audit;
        this.notify = notify;
        this.slotInclude = {
            group: { include: { subject: true } },
            teacher: true,
            room: true,
        };
    }
    serializeSlot(s, conflictIds = []) {
        return {
            id: s.id,
            dayOfWeek: s.dayOfWeek,
            startMin: s.startMin,
            endMin: s.endMin,
            groupId: s.groupId,
            groupName: s.group.name,
            subjectId: s.group.subject.id,
            subjectName: s.group.subject.name,
            subjectCode: s.group.subject.code,
            subjectColor: s.group.subject.color,
            teacherId: s.teacherId,
            teacherName: `${s.teacher.title || ''} ${s.teacher.lastName}`.trim(),
            roomId: s.roomId,
            roomCode: s.room.code,
            hasConflict: conflictIds.length > 0,
            conflictWith: conflictIds,
        };
    }
    async allSlots(schoolId) {
        return this.prisma.scheduleSlot.findMany({
            where: { schoolId, deletedAt: null },
            include: this.slotInclude,
            orderBy: [{ dayOfWeek: 'asc' }, { startMin: 'asc' }],
        });
    }
    async listSlots(schoolId, f) {
        let slots = await this.allSlots(schoolId);
        const conflicts = findConflicts(slots);
        if (f.subjectId)
            slots = slots.filter((s) => s.group.subjectId === f.subjectId);
        if (f.groupId)
            slots = slots.filter((s) => s.groupId === f.groupId);
        if (f.teacherId)
            slots = slots.filter((s) => s.teacherId === f.teacherId);
        if (f.roomId)
            slots = slots.filter((s) => s.roomId === f.roomId);
        if (f.studentId) {
            const enrollments = await this.prisma.enrollment.findMany({
                where: { studentId: f.studentId, status: 'ACTIVE', deletedAt: null },
            });
            const groupIds = enrollments.map((e) => e.groupId);
            slots = slots.filter((s) => groupIds.includes(s.groupId));
        }
        return slots.map((s) => this.serializeSlot(s, conflicts.get(s.id) || []));
    }
    async listConflicts(schoolId) {
        const slots = await this.allSlots(schoolId);
        const conflicts = findConflicts(slots);
        const byId = new Map(slots.map((s) => [s.id, s]));
        const seen = new Set();
        const pairs = [];
        for (const [id, others] of conflicts) {
            for (const other of others) {
                const key = [id, other].sort().join(':');
                if (seen.has(key))
                    continue;
                seen.add(key);
                const a = byId.get(id);
                const b = byId.get(other);
                pairs.push({
                    a: this.serializeSlot(a, [b.id]),
                    b: this.serializeSlot(b, [a.id]),
                    reason: a.roomId === b.roomId ? 'room' : 'teacher',
                });
            }
        }
        return pairs;
    }
    async detectForSlot(schoolId, candidate, excludeId) {
        const slots = (await this.allSlots(schoolId)).filter((s) => s.id !== excludeId);
        const all = [...slots, { ...candidate, id: candidate.id || '__new__' }];
        const conflicts = findConflicts(all);
        const ids = conflicts.get(candidate.id || '__new__') || [];
        const byId = new Map(slots.map((s) => [s.id, s]));
        return ids.map((cid) => this.serializeSlot(byId.get(cid), [candidate.id || '__new__']));
    }
    async createSlot(schoolId, actorId, dto) {
        const conflicts = await this.detectForSlot(schoolId, { id: '__new__', ...dto });
        const slot = await this.prisma.scheduleSlot.create({
            data: { schoolId, ...dto, hasConflict: conflicts.length > 0, createdBy: actorId },
            include: this.slotInclude,
        });
        this.audit.log({ schoolId, actorId, action: 'schedule.slot.create', entityType: 'ScheduleSlot', entityId: slot.id, after: dto });
        if (conflicts.length > 0) {
            this.notify.emit({
                schoolId, type: 'schedule.conflict', tone: 'WARNING', icon: 'calendar',
                title: "Conflit d'emploi du temps",
                body: `${slot.room.code} — ${['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'][dto.dayOfWeek]} ${fmtHour(dto.startMin)} (chevauchement)`,
                entityType: 'ScheduleSlot', entityId: slot.id,
            });
        }
        return { slot: this.serializeSlot(slot, conflicts.map((c) => c.id)), conflicts };
    }
    async updateSlot(schoolId, actorId, id, dto) {
        const before = await this.prisma.scheduleSlot.findFirst({ where: { id, schoolId, deletedAt: null } });
        if (!before)
            throw new common_1.NotFoundException('Séance introuvable.');
        const merged = { ...before, ...dto };
        const conflicts = await this.detectForSlot(schoolId, { id, dayOfWeek: merged.dayOfWeek, startMin: merged.startMin, endMin: merged.endMin, roomId: merged.roomId, teacherId: merged.teacherId }, id);
        const slot = await this.prisma.scheduleSlot.update({
            where: { id },
            data: { ...dto, hasConflict: conflicts.length > 0, updatedBy: actorId },
            include: this.slotInclude,
        });
        this.audit.log({ schoolId, actorId, action: 'schedule.slot.update', entityType: 'ScheduleSlot', entityId: id, before, after: dto });
        return { slot: this.serializeSlot(slot, conflicts.map((c) => c.id)), conflicts };
    }
    async deleteSlot(schoolId, actorId, id) {
        const slot = await this.prisma.scheduleSlot.findFirst({ where: { id, schoolId, deletedAt: null } });
        if (!slot)
            throw new common_1.NotFoundException('Séance introuvable.');
        await this.prisma.scheduleSlot.update({ where: { id }, data: { deletedAt: new Date(), updatedBy: actorId } });
        this.audit.log({ schoolId, actorId, action: 'schedule.slot.delete', entityType: 'ScheduleSlot', entityId: id, before: slot });
        return { ok: true };
    }
    async sessionsForDate(schoolId, dateStr) {
        const date = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date(new Date().toDateString());
        const dayOfWeek = date.getDay();
        const slots = await this.prisma.scheduleSlot.findMany({
            where: { schoolId, dayOfWeek, deletedAt: null },
        });
        for (const slot of slots) {
            await this.prisma.classSession.upsert({
                where: { slotId_date: { slotId: slot.id, date } },
                update: {},
                create: {
                    schoolId,
                    slotId: slot.id,
                    groupId: slot.groupId,
                    teacherId: slot.teacherId,
                    roomId: slot.roomId,
                    date,
                    startMin: slot.startMin,
                    endMin: slot.endMin,
                },
            });
        }
        const sessions = await this.prisma.classSession.findMany({
            where: { schoolId, date, deletedAt: null, status: { not: 'CANCELLED' } },
            include: {
                group: {
                    include: {
                        subject: true,
                        enrollments: { where: { status: 'ACTIVE', deletedAt: null } },
                    },
                },
                teacher: true,
                room: true,
                attendanceRecords: { where: { deletedAt: null } },
            },
            orderBy: { startMin: 'asc' },
        });
        const now = new Date();
        const isToday = now.toDateString() === date.toDateString();
        const nowMin = now.getHours() * 60 + now.getMinutes();
        return sessions.map((s) => {
            const marked = s.attendanceRecords.length > 0;
            let status;
            if (date < new Date(now.toDateString()))
                status = 'DONE';
            else if (!isToday)
                status = 'SCHEDULED';
            else if (nowMin >= s.endMin)
                status = 'DONE';
            else if (nowMin >= s.startMin)
                status = 'ONGOING';
            else
                status = 'SCHEDULED';
            const present = s.attendanceRecords.filter((a) => a.status === 'PRESENT' || a.status === 'LATE').length;
            const atRisk = s.group.enrollments.filter((e) => e.sessionsRemaining <= 0).length;
            return {
                id: s.id,
                date: s.date,
                startMin: s.startMin,
                endMin: s.endMin,
                from: fmtHour(s.startMin),
                to: fmtHour(s.endMin),
                status,
                attendanceMarked: marked,
                groupId: s.groupId,
                groupName: s.group.name,
                subjectId: s.group.subject.id,
                subjectName: s.group.subject.name,
                subjectCode: s.group.subject.code,
                subjectColor: s.group.subject.color,
                teacherName: `${s.teacher.title || ''} ${s.teacher.lastName}`.trim(),
                roomCode: s.room.code,
                present,
                total: s.group.enrollments.length,
                alerts: atRisk,
            };
        });
    }
};
exports.ScheduleService = ScheduleService;
exports.ScheduleService = ScheduleService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService,
        notify_service_1.NotifyService])
], ScheduleService);
//# sourceMappingURL=schedule.service.js.map