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
exports.StudentsService = void 0;
const common_1 = require("@nestjs/common");
const audit_service_1 = require("../../core/audit.service");
const notify_service_1 = require("../../core/notify.service");
const prisma_service_1 = require("../../core/prisma.service");
const types_1 = require("../../core/types");
const AV_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6'];
let StudentsService = class StudentsService {
    constructor(prisma, audit, notify) {
        this.prisma = prisma;
        this.audit = audit;
        this.notify = notify;
    }
    async recomputeRollups(tx, studentId) {
        const enrollments = await tx.enrollment.findMany({
            where: { studentId, status: 'ACTIVE', deletedAt: null },
        });
        const monthlyTotal = enrollments.reduce((s, e) => s + Number(e.monthlyFee), 0);
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const payments = await tx.payment.aggregate({
            where: { studentId, status: 'COMPLETED', deletedAt: null, paidAt: { gte: monthStart } },
            _sum: { amount: true },
        });
        const paid = Number(payments._sum.amount || 0);
        const outstanding = Math.max(0, monthlyTotal - paid);
        let paymentStatus = 'OK';
        if (monthlyTotal > 0) {
            if (paid <= 0)
                paymentStatus = 'UNPAID';
            else if (paid < monthlyTotal)
                paymentStatus = 'PARTIAL';
        }
        await tx.student.update({
            where: { id: studentId },
            data: { monthlyTotal, paidThisMonth: paid, outstanding, paymentStatus },
        });
        return { monthlyTotal, paid, outstanding, paymentStatus };
    }
    listWhere(schoolId, q, f) {
        const where = { schoolId, deletedAt: null };
        if (f.level && f.level !== 'all')
            where.level = f.level;
        if (f.paymentStatus)
            where.paymentStatus = f.paymentStatus.toUpperCase();
        if (f.view === 'unpaid')
            where.paymentStatus = 'UNPAID';
        if (f.view === 'partial')
            where.paymentStatus = 'PARTIAL';
        if (f.view === 'low')
            where.enrollments = { some: { status: 'ACTIVE', deletedAt: null, sessionsRemaining: { lte: 1 } } };
        if (f.view === 'new') {
            const d = new Date();
            d.setDate(d.getDate() - 60);
            where.joinedAt = { gte: d };
        }
        if (q.search) {
            where.OR = [
                { firstName: { contains: q.search, mode: 'insensitive' } },
                { lastName: { contains: q.search, mode: 'insensitive' } },
                { matricule: { contains: q.search, mode: 'insensitive' } },
            ];
        }
        return where;
    }
    serialize(s) {
        return {
            ...s,
            monthlyTotal: Number(s.monthlyTotal),
            paidThisMonth: Number(s.paidThisMonth),
            outstanding: Number(s.outstanding),
            enrollments: s.enrollments?.map((e) => ({
                id: e.id,
                groupId: e.groupId,
                groupName: e.group?.name,
                subjectId: e.group?.subject?.id,
                subjectName: e.group?.subject?.name,
                subjectCode: e.group?.subject?.code,
                subjectColor: e.group?.subject?.color,
                monthlyFee: Number(e.monthlyFee),
                sessionsRemaining: e.sessionsRemaining,
                status: e.status,
            })),
        };
    }
    async list(schoolId, q, f) {
        const where = this.listWhere(schoolId, q, f);
        const sortable = {
            name: 'lastName', level: 'level', monthlyTotal: 'monthlyTotal',
            paymentStatus: 'paymentStatus', createdAt: 'createdAt',
        };
        const orderBy = q.sortKey && sortable[q.sortKey]
            ? { [sortable[q.sortKey]]: q.sortDir }
            : { lastName: 'asc' };
        const [total, rows, counts] = await Promise.all([
            this.prisma.student.count({ where }),
            this.prisma.student.findMany({
                where, orderBy, skip: q.skip, take: q.limit,
                include: {
                    enrollments: {
                        where: { status: 'ACTIVE', deletedAt: null },
                        include: { group: { include: { subject: true } } },
                    },
                },
            }),
            this.viewCounts(schoolId),
        ]);
        return { data: { items: rows.map((r) => this.serialize(r)), viewCounts: counts }, meta: (0, types_1.listMeta)(q.page, q.limit, total) };
    }
    async viewCounts(schoolId) {
        const base = { schoolId, deletedAt: null };
        const newSince = new Date();
        newSince.setDate(newSince.getDate() - 60);
        const [all, unpaid, partial, low, recent] = await Promise.all([
            this.prisma.student.count({ where: base }),
            this.prisma.student.count({ where: { ...base, paymentStatus: 'UNPAID' } }),
            this.prisma.student.count({ where: { ...base, paymentStatus: 'PARTIAL' } }),
            this.prisma.student.count({
                where: { ...base, enrollments: { some: { status: 'ACTIVE', deletedAt: null, sessionsRemaining: { lte: 1 } } } },
            }),
            this.prisma.student.count({ where: { ...base, joinedAt: { gte: newSince } } }),
        ]);
        return { all, unpaid, partial, low, new: recent };
    }
    async getOne(schoolId, id) {
        const s = await this.prisma.student.findFirst({
            where: { id, schoolId, deletedAt: null },
            include: {
                enrollments: {
                    where: { deletedAt: null },
                    include: { group: { include: { subject: true } } },
                },
                guardians: { where: { deletedAt: null }, include: { guardian: true } },
            },
        });
        if (!s)
            throw new common_1.NotFoundException('Élève introuvable.');
        return this.serialize(s);
    }
    async nextMatricule(tx, schoolId) {
        const count = await tx.student.count({ where: { schoolId } });
        return `AF-${1024 + count}`;
    }
    async create(schoolId, actorId, dto) {
        const result = await this.prisma.$transaction(async (tx) => {
            const matricule = await this.nextMatricule(tx, schoolId);
            const student = await tx.student.create({
                data: {
                    schoolId,
                    matricule,
                    firstName: dto.firstName,
                    lastName: dto.lastName,
                    level: dto.level,
                    email: dto.email,
                    phone: dto.phone,
                    parentPhone: dto.parentPhone,
                    color: AV_COLORS[Math.floor(Math.random() * AV_COLORS.length)],
                    createdBy: actorId,
                },
            });
            if (dto.groupIds?.length) {
                const groups = await tx.group.findMany({
                    where: { id: { in: dto.groupIds }, schoolId, deletedAt: null },
                    include: { subject: true },
                });
                for (const g of groups) {
                    await tx.enrollment.create({
                        data: {
                            schoolId,
                            studentId: student.id,
                            groupId: g.id,
                            monthlyFee: g.monthlyFee ?? g.subject.monthlyFee,
                            sessionsRemaining: 0,
                            createdBy: actorId,
                        },
                    });
                }
            }
            await this.recomputeRollups(tx, student.id);
            return student;
        });
        this.audit.log({ schoolId, actorId, action: 'student.create', entityType: 'Student', entityId: result.id, after: dto });
        this.notify.emit({
            schoolId, type: 'student.enrolled', tone: 'INFO', icon: 'user-plus',
            title: 'Nouvel élève inscrit',
            body: `${dto.firstName} ${dto.lastName} — ${dto.groupIds?.length || 0} groupe(s)`,
            entityType: 'Student', entityId: result.id,
        });
        return this.getOne(schoolId, result.id);
    }
    async update(schoolId, actorId, id, dto) {
        const before = await this.getOne(schoolId, id);
        await this.prisma.$transaction(async (tx) => {
            const { groupIds, ...identity } = dto;
            await tx.student.update({ where: { id }, data: { ...identity, updatedBy: actorId } });
            if (groupIds) {
                const current = await tx.enrollment.findMany({
                    where: { studentId: id, status: 'ACTIVE', deletedAt: null },
                });
                const currentIds = current.map((e) => e.groupId);
                const toAdd = groupIds.filter((g) => !currentIds.includes(g));
                const toRemove = current.filter((e) => !groupIds.includes(e.groupId));
                for (const e of toRemove) {
                    await tx.enrollment.update({
                        where: { id: e.id },
                        data: { status: 'WITHDRAWN', withdrawnAt: new Date(), updatedBy: actorId },
                    });
                }
                if (toAdd.length) {
                    const groups = await tx.group.findMany({
                        where: { id: { in: toAdd }, schoolId, deletedAt: null },
                        include: { subject: true },
                    });
                    for (const g of groups) {
                        await tx.enrollment.create({
                            data: {
                                schoolId, studentId: id, groupId: g.id,
                                monthlyFee: g.monthlyFee ?? g.subject.monthlyFee,
                                sessionsRemaining: 0, createdBy: actorId,
                            },
                        });
                    }
                }
            }
            await this.recomputeRollups(tx, id);
        });
        this.audit.log({ schoolId, actorId, action: 'student.update', entityType: 'Student', entityId: id, before, after: dto });
        return this.getOne(schoolId, id);
    }
    async remove(schoolId, actorId, id) {
        await this.getOne(schoolId, id);
        await this.prisma.$transaction(async (tx) => {
            await tx.enrollment.updateMany({
                where: { studentId: id, status: 'ACTIVE', deletedAt: null },
                data: { status: 'WITHDRAWN', withdrawnAt: new Date(), updatedBy: actorId },
            });
            await tx.student.update({
                where: { id },
                data: { deletedAt: new Date(), updatedBy: actorId },
            });
        });
        this.audit.log({ schoolId, actorId, action: 'student.withdraw', entityType: 'Student', entityId: id });
        return { ok: true };
    }
    async payments(schoolId, id, q) {
        const where = { schoolId, studentId: id, deletedAt: null };
        const [total, rows] = await Promise.all([
            this.prisma.payment.count({ where }),
            this.prisma.payment.findMany({
                where, orderBy: { paidAt: 'desc' }, skip: q.skip, take: q.limit,
                include: { enrollment: { include: { group: { include: { subject: true } } } } },
            }),
        ]);
        return {
            data: rows.map((p) => ({
                id: p.id, amount: Number(p.amount), method: p.method, status: p.status,
                paidAt: p.paidAt, receiptNumber: p.receiptNumber,
                subjectName: p.enrollment?.group?.subject?.name || '—',
                sessionsCredited: p.sessionsCredited,
            })),
            meta: (0, types_1.listMeta)(q.page, q.limit, total),
        };
    }
    async attendance(schoolId, id, q) {
        const where = { schoolId, studentId: id, deletedAt: null };
        const [total, rows, present] = await Promise.all([
            this.prisma.attendanceRecord.count({ where }),
            this.prisma.attendanceRecord.findMany({
                where, orderBy: { createdAt: 'desc' }, skip: q.skip, take: q.limit,
                include: { session: { include: { group: { include: { subject: true } } } } },
            }),
            this.prisma.attendanceRecord.count({ where: { ...where, status: { in: ['PRESENT', 'LATE'] } } }),
        ]);
        return {
            data: {
                items: rows.map((a) => ({
                    id: a.id, status: a.status, date: a.session.date,
                    subjectName: a.session.group.subject.name, groupName: a.session.group.name,
                })),
                stats: { total, present, absent: total - present, rate: total ? Math.round((present / total) * 100) : 100 },
            },
            meta: (0, types_1.listMeta)(q.page, q.limit, total),
        };
    }
    async timeline(schoolId, id) {
        const [payments, attendance, enrollments, student] = await Promise.all([
            this.prisma.payment.findMany({
                where: { schoolId, studentId: id, deletedAt: null },
                orderBy: { paidAt: 'desc' }, take: 10,
                include: { enrollment: { include: { group: { include: { subject: true } } } } },
            }),
            this.prisma.attendanceRecord.findMany({
                where: { schoolId, studentId: id, deletedAt: null },
                orderBy: { createdAt: 'desc' }, take: 10,
                include: { session: { include: { group: { include: { subject: true } } } } },
            }),
            this.prisma.enrollment.findMany({
                where: { schoolId, studentId: id, deletedAt: null },
                orderBy: { createdAt: 'desc' },
                include: { group: { include: { subject: true } } },
            }),
            this.prisma.student.findFirst({ where: { id, schoolId } }),
        ]);
        const events = [];
        for (const p of payments)
            events.push({
                icon: 'wallet', tone: 'success',
                title: `Paiement de ${Number(p.amount).toLocaleString('fr-FR')} DA`,
                body: `${p.enrollment?.group?.subject?.name || 'Compte'} · ${p.method}`, at: p.paidAt,
            });
        for (const a of attendance)
            events.push({
                icon: a.status === 'ABSENT' ? 'x' : 'clipboard-check',
                tone: a.status === 'ABSENT' ? 'danger' : 'info',
                title: a.status === 'ABSENT' ? 'Absence signalée' : a.status === 'LATE' ? 'Retard signalé' : 'Présent en cours',
                body: `${a.session.group.subject.name} ${a.session.group.name}`, at: a.createdAt,
            });
        for (const e of enrollments)
            events.push({
                icon: 'user-plus', tone: 'primary',
                title: `Inscription au groupe ${e.group.name}`,
                body: e.group.subject.name, at: e.createdAt,
            });
        if (student)
            events.push({ icon: 'sparkles', tone: 'neutral', title: 'Compte créé', body: 'Inscription initiale', at: student.createdAt });
        return events.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 20);
    }
    async exportCsv(schoolId, f) {
        const where = this.listWhere(schoolId, { page: 1, limit: 0, skip: 0, sortDir: 'asc' }, f);
        const rows = await this.prisma.student.findMany({
            where, orderBy: { lastName: 'asc' },
            include: { enrollments: { where: { status: 'ACTIVE', deletedAt: null }, include: { group: { include: { subject: true } } } } },
        });
        const PS = { OK: 'À jour', PARTIAL: 'Partiel', UNPAID: 'Impayé' };
        return rows.map((s) => ({
            matricule: s.matricule,
            lastName: s.lastName,
            firstName: s.firstName,
            level: s.level,
            phone: s.phone || '',
            parentPhone: s.parentPhone || '',
            email: s.email || '',
            groups: s.enrollments.map((e) => `${e.group.subject.code} ${e.group.name}`).join(' | '),
            monthlyTotal: Number(s.monthlyTotal),
            paidThisMonth: Number(s.paidThisMonth),
            outstanding: Number(s.outstanding),
            paymentStatus: PS[s.paymentStatus] || s.paymentStatus,
        }));
    }
    async remind(schoolId, actorId, studentIds) {
        const students = await this.prisma.student.findMany({
            where: { id: { in: studentIds }, schoolId, deletedAt: null },
        });
        for (const s of students) {
            const message = `Rappel: le règlement des frais de scolarité de ${s.firstName} ${s.lastName} (${s.matricule}) est attendu. Lycée Al-Farabi.`;
            await this.prisma.paymentReminder.create({
                data: {
                    schoolId, studentId: s.id, channel: 'SMS', message,
                    status: 'SENT', sentAt: new Date(), triggeredById: actorId, createdBy: actorId,
                },
            });
        }
        this.audit.log({
            schoolId, actorId, action: 'student.remind', entityType: 'Student',
            after: { count: students.length },
        });
        this.notify.emit({
            schoolId, type: 'reminder.sent', tone: 'INFO', icon: 'send',
            title: `${students.length} relance(s) envoyée(s)`,
            body: students.map((s) => `${s.firstName} ${s.lastName}`).slice(0, 3).join(', ') + (students.length > 3 ? '…' : ''),
        });
        return { sent: students.length };
    }
};
exports.StudentsService = StudentsService;
exports.StudentsService = StudentsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService,
        notify_service_1.NotifyService])
], StudentsService);
//# sourceMappingURL=students.service.js.map