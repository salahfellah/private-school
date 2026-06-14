import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../../core/audit.service';
import { NotifyService } from '../../core/notify.service';
import { PrismaService } from '../../core/prisma.service';

export interface SlotInput {
  groupId: string;
  teacherId: string;
  roomId: string;
  dayOfWeek: number;
  startMin: number;
  endMin: number;
  isSupplementary?: boolean;
  date?: string | null; // 'YYYY-MM-DD' for a one-off séance supplémentaire; null = recurring weekly
}

interface SlotLike {
  id: string;
  dayOfWeek: number;
  startMin: number;
  endMin: number;
  roomId: string;
  teacherId: string;
  date?: string | null;
}

/**
 * Pure conflict rule: time overlap ∧ (same room ∨ same teacher) on the same occurrence.
 * Two dated (supplementary) séances only clash on the SAME date; otherwise — when at
 * least one is recurring — the weekday is what matters (a recurring slot occupies that
 * weekday every week, including the dated séance's day).
 */
export function findConflicts(slots: SlotLike[]): Map<string, string[]> {
  const conflicts = new Map<string, string[]>();
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      const a = slots[i];
      const b = slots[j];
      const sameOccurrence = a.date && b.date ? a.date === b.date : a.dayOfWeek === b.dayOfWeek;
      if (!sameOccurrence) continue;
      const overlap = a.startMin < b.endMin && b.startMin < a.endMin;
      if (overlap && (a.roomId === b.roomId || a.teacherId === b.teacherId)) {
        conflicts.set(a.id, [...(conflicts.get(a.id) || []), b.id]);
        conflicts.set(b.id, [...(conflicts.get(b.id) || []), a.id]);
      }
    }
  }
  return conflicts;
}

/** Weekday (0=Sun…6=Sat) of a 'YYYY-MM-DD' string, computed in UTC to avoid TZ drift. */
function weekdayOf(dateStr: string): number {
  return new Date(`${dateStr}T00:00:00Z`).getUTCDay();
}

/** A @db.Date column comes back as a Date at UTC-midnight; render it as 'YYYY-MM-DD'. */
function toDateStr(d: Date | null | undefined): string | null {
  return d ? d.toISOString().slice(0, 10) : null;
}

const fmtHour = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

@Injectable()
export class ScheduleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notify: NotifyService,
  ) {}

  private slotInclude = {
    group: { include: { subject: true } },
    teacher: true,
    room: true,
  } as const;

  private serializeSlot(s: any, conflictIds: string[] = []) {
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
      isSupplementary: s.isSupplementary,
      date: toDateStr(s.date),
      hasConflict: conflictIds.length > 0,
      conflictWith: conflictIds,
    };
  }

  /** Projection used by the conflict detector (date normalised to a comparable string). */
  private slotLike(s: any): SlotLike {
    return { id: s.id, dayOfWeek: s.dayOfWeek, startMin: s.startMin, endMin: s.endMin, roomId: s.roomId, teacherId: s.teacherId, date: toDateStr(s.date) };
  }

  private async allSlots(schoolId: string) {
    return this.prisma.scheduleSlot.findMany({
      where: { schoolId, deletedAt: null },
      include: this.slotInclude,
      orderBy: [{ dayOfWeek: 'asc' }, { startMin: 'asc' }],
    });
  }

  async listSlots(schoolId: string, f: { subjectId?: string; groupId?: string; teacherId?: string; roomId?: string; studentId?: string }) {
    let slots = await this.allSlots(schoolId);
    const conflicts = findConflicts(slots.map((s) => this.slotLike(s)));
    if (f.subjectId) slots = slots.filter((s) => s.group.subjectId === f.subjectId);
    if (f.groupId) slots = slots.filter((s) => s.groupId === f.groupId);
    if (f.teacherId) slots = slots.filter((s) => s.teacherId === f.teacherId);
    if (f.roomId) slots = slots.filter((s) => s.roomId === f.roomId);
    if (f.studentId) {
      const enrollments = await this.prisma.enrollment.findMany({
        where: { studentId: f.studentId, status: 'ACTIVE', deletedAt: null },
      });
      const groupIds = enrollments.map((e) => e.groupId);
      slots = slots.filter((s) => groupIds.includes(s.groupId));
    }
    return slots.map((s) => this.serializeSlot(s, conflicts.get(s.id) || []));
  }

  async listConflicts(schoolId: string) {
    const slots = await this.allSlots(schoolId);
    const conflicts = findConflicts(slots.map((s) => this.slotLike(s)));
    const byId = new Map(slots.map((s) => [s.id, s]));
    const seen = new Set<string>();
    const pairs: any[] = [];
    for (const [id, others] of conflicts) {
      for (const other of others) {
        const key = [id, other].sort().join(':');
        if (seen.has(key)) continue;
        seen.add(key);
        const a = byId.get(id)!;
        const b = byId.get(other)!;
        pairs.push({
          a: this.serializeSlot(a, [b.id]),
          b: this.serializeSlot(b, [a.id]),
          reason: a.roomId === b.roomId ? 'room' : 'teacher',
        });
      }
    }
    return pairs;
  }

  private async detectForSlot(schoolId: string, candidate: SlotLike, excludeId?: string) {
    const rows = (await this.allSlots(schoolId)).filter((s) => s.id !== excludeId);
    const all = [...rows.map((s) => this.slotLike(s)), { ...candidate, id: candidate.id || '__new__' }];
    const conflicts = findConflicts(all);
    const ids = conflicts.get(candidate.id || '__new__') || [];
    const byId = new Map(rows.map((s) => [s.id, s]));
    return ids.map((cid) => this.serializeSlot(byId.get(cid)!, [candidate.id || '__new__']));
  }

  /** Resolve the occurrence for a write: a séance supplémentaire is pinned to an exact
   *  date (weekday derived from it); a regular séance recurs weekly on its weekday. */
  private resolveOccurrence(isSupplementary: boolean, dateStr: string | null, fallbackDay: number) {
    if (isSupplementary) {
      if (!dateStr) throw new BadRequestException('Date requise pour une séance supplémentaire.');
      return { dayOfWeek: weekdayOf(dateStr), date: new Date(`${dateStr}T00:00:00Z`), dateStr };
    }
    return { dayOfWeek: fallbackDay, date: null as Date | null, dateStr: null as string | null };
  }

  async createSlot(schoolId: string, actorId: string, dto: SlotInput) {
    const isSupp = !!dto.isSupplementary;
    const occ = this.resolveOccurrence(isSupp, dto.date ?? null, dto.dayOfWeek);
    const conflicts = await this.detectForSlot(schoolId, {
      id: '__new__', dayOfWeek: occ.dayOfWeek, startMin: dto.startMin, endMin: dto.endMin,
      roomId: dto.roomId, teacherId: dto.teacherId, date: occ.dateStr,
    });
    if (conflicts.length > 0) throw this.conflictError(conflicts);
    const slot = await this.prisma.scheduleSlot.create({
      data: {
        schoolId, groupId: dto.groupId, teacherId: dto.teacherId, roomId: dto.roomId,
        dayOfWeek: occ.dayOfWeek, startMin: dto.startMin, endMin: dto.endMin,
        isSupplementary: isSupp, date: occ.date, hasConflict: false, createdBy: actorId,
      },
      include: this.slotInclude,
    });
    this.audit.log({ schoolId, actorId, action: 'schedule.slot.create', entityType: 'ScheduleSlot', entityId: slot.id, after: dto });
    return { slot: this.serializeSlot(slot, []), conflicts: [] };
  }

  async updateSlot(schoolId: string, actorId: string, id: string, dto: Partial<SlotInput>) {
    const before = await this.prisma.scheduleSlot.findFirst({ where: { id, schoolId, deletedAt: null } });
    if (!before) throw new NotFoundException('Séance introuvable.');
    const isSupp = dto.isSupplementary ?? before.isSupplementary;
    const dateStr = dto.date !== undefined ? dto.date : toDateStr(before.date);
    const occ = this.resolveOccurrence(isSupp, dateStr ?? null, dto.dayOfWeek ?? before.dayOfWeek);
    const conflicts = await this.detectForSlot(
      schoolId,
      {
        id, dayOfWeek: occ.dayOfWeek,
        startMin: dto.startMin ?? before.startMin, endMin: dto.endMin ?? before.endMin,
        roomId: dto.roomId ?? before.roomId, teacherId: dto.teacherId ?? before.teacherId, date: occ.dateStr,
      },
      id,
    );
    if (conflicts.length > 0) throw this.conflictError(conflicts);
    const slot = await this.prisma.scheduleSlot.update({
      where: { id },
      data: {
        ...(dto.groupId !== undefined ? { groupId: dto.groupId } : {}),
        ...(dto.teacherId !== undefined ? { teacherId: dto.teacherId } : {}),
        ...(dto.roomId !== undefined ? { roomId: dto.roomId } : {}),
        ...(dto.startMin !== undefined ? { startMin: dto.startMin } : {}),
        ...(dto.endMin !== undefined ? { endMin: dto.endMin } : {}),
        dayOfWeek: occ.dayOfWeek, isSupplementary: isSupp, date: occ.date,
        hasConflict: false, updatedBy: actorId,
      },
      include: this.slotInclude,
    });
    this.audit.log({ schoolId, actorId, action: 'schedule.slot.update', entityType: 'ScheduleSlot', entityId: id, before, after: dto });
    return { slot: this.serializeSlot(slot, []), conflicts: [] };
  }

  /** Reject a slot that would overlap an existing room/teacher booking. The
   *  conflicting séances ride along in `details` so the client can list them. */
  private conflictError(conflicts: any[]) {
    return new ConflictException({
      code: 'SCHEDULE_CONFLICT',
      message: "Conflit détecté : chevauchement de salle ou d'enseignant. Séance non enregistrée.",
      details: conflicts,
    });
  }

  async deleteSlot(schoolId: string, actorId: string, id: string) {
    const slot = await this.prisma.scheduleSlot.findFirst({ where: { id, schoolId, deletedAt: null } });
    if (!slot) throw new NotFoundException('Séance introuvable.');
    await this.prisma.scheduleSlot.update({ where: { id }, data: { deletedAt: new Date(), updatedBy: actorId } });
    this.audit.log({ schoolId, actorId, action: 'schedule.slot.delete', entityType: 'ScheduleSlot', entityId: id, before: slot });
    return { ok: true };
  }

  /**
   * Dated sessions for a day. Materializes ClassSession rows from the weekly
   * template on first access, then returns them with a time-derived status.
   */
  async sessionsForDate(schoolId: string, dateStr?: string) {
    const date = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date(new Date().toDateString());
    const dayOfWeek = date.getDay();
    // Match the @db.Date storage (UTC-midnight) for the supplementary date filter.
    const ymd = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const dateUtc = new Date(`${ymd}T00:00:00Z`);

    // Recurring séances match the weekday; one-off supplementary séances only on their exact date.
    const slots = await this.prisma.scheduleSlot.findMany({
      where: {
        schoolId, dayOfWeek, deletedAt: null,
        OR: [{ isSupplementary: false }, { isSupplementary: true, date: dateUtc }],
      },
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
      let status: string;
      if (date < new Date(now.toDateString())) status = 'DONE';
      else if (!isToday) status = 'SCHEDULED';
      else if (nowMin >= s.endMin) status = 'DONE';
      else if (nowMin >= s.startMin) status = 'ONGOING';
      else status = 'SCHEDULED';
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
}
