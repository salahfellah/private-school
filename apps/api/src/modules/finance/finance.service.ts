import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PaymentMethod } from '@prisma/client';
import { AuditService } from '../../core/audit.service';
import { NotifyService } from '../../core/notify.service';
import { PrismaService } from '../../core/prisma.service';
import { ListQuery, listMeta } from '../../core/types';
import { StudentsService } from '../students/students.service';

const MONTHS_FR = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jui', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

@Injectable()
export class FinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly students: StudentsService,
    private readonly audit: AuditService,
    private readonly notify: NotifyService,
  ) {}

  // ---------- overview ----------

  async overview(schoolId: string, range: '6m' | '12m' | 'year' = '12m') {
    const months = range === '6m' ? 6 : 12;
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);

    const payments = await this.prisma.payment.findMany({
      where: { schoolId, status: 'COMPLETED', deletedAt: null, paidAt: { gte: start } },
      include: { enrollment: { include: { group: { include: { subject: true } } } } },
    });

    // Billed baseline = total of active enrollments (flat per month).
    const enrollments = await this.prisma.enrollment.findMany({
      where: { schoolId, status: 'ACTIVE', deletedAt: null },
    });
    const billedMonthly = enrollments.reduce((s, e) => s + Number(e.monthlyFee), 0);

    const series: { m: string; year: number; month: number; collected: number; billed: number }[] = [];
    for (let i = 0; i < months; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - (months - 1) + i, 1);
      series.push({ m: MONTHS_FR[d.getMonth()], year: d.getFullYear(), month: d.getMonth(), collected: 0, billed: billedMonthly });
    }
    for (const p of payments) {
      const idx = series.findIndex((s) => s.year === p.paidAt.getFullYear() && s.month === p.paidAt.getMonth());
      if (idx >= 0) series[idx].collected += Number(p.amount);
    }

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const collectedMonth = payments
      .filter((p) => p.paidAt >= monthStart)
      .reduce((s, p) => s + Number(p.amount), 0);

    const [unpaid, partial, outstandingAgg] = await Promise.all([
      this.prisma.student.count({ where: { schoolId, deletedAt: null, paymentStatus: 'UNPAID' } }),
      this.prisma.student.count({ where: { schoolId, deletedAt: null, paymentStatus: 'PARTIAL' } }),
      this.prisma.student.aggregate({ where: { schoolId, deletedAt: null }, _sum: { outstanding: true } }),
    ]);
    const outstanding = Number(outstandingAgg._sum.outstanding || 0);

    // Revenue by subject — cumulative over the loaded range.
    const bySubject = new Map<string, { name: string; color: string; revenue: number }>();
    for (const p of payments) {
      const subject = p.enrollment?.group?.subject;
      const key = subject?.id || 'other';
      const cur = bySubject.get(key) || { name: subject?.name || 'Autres', color: subject?.color || '#94a3b8', revenue: 0 };
      cur.revenue += Number(p.amount);
      bySubject.set(key, cur);
    }

    return {
      kpis: {
        collectedMonth,
        billedMonth: billedMonthly,
        outstanding,
        unpaidCount: unpaid,
        partialCount: partial,
        recoveryRate: billedMonthly > 0 ? Math.round((collectedMonth / billedMonthly) * 100) : 100,
      },
      series,
      bySubject: [...bySubject.values()].sort((a, b) => b.revenue - a.revenue),
    };
  }

  // ---------- transactions ----------

  async transactions(schoolId: string, q: ListQuery, f: { method?: string }) {
    const where: any = { schoolId, deletedAt: null };
    if (f.method) where.method = f.method;
    const [total, rows] = await Promise.all([
      this.prisma.payment.count({ where }),
      this.prisma.payment.findMany({
        where, orderBy: { paidAt: 'desc' }, skip: q.skip, take: q.limit,
        include: {
          student: true,
          enrollment: { include: { group: { include: { subject: true } } } },
        },
      }),
    ]);
    return {
      data: rows.map((p) => ({
        id: p.id,
        amount: Number(p.amount),
        method: p.method,
        status: p.status,
        paidAt: p.paidAt,
        receiptNumber: p.receiptNumber,
        studentId: p.studentId,
        studentName: `${p.student.firstName} ${p.student.lastName}`,
        studentColor: p.student.color,
        studentPaymentStatus: p.student.paymentStatus,
        subjectName: p.enrollment?.group?.subject?.name || '—',
      })),
      meta: listMeta(q.page, q.limit, total),
    };
  }

  /** All payments as flat rows for CSV export (newest first, no pagination). */
  async exportCsv(schoolId: string, f: { method?: string }) {
    const where: any = { schoolId, deletedAt: null };
    if (f.method) where.method = f.method;
    const rows = await this.prisma.payment.findMany({
      where, orderBy: { paidAt: 'desc' },
      include: { student: true, enrollment: { include: { group: { include: { subject: true } } } } },
    });
    const ST: Record<string, string> = { COMPLETED: 'Validé', VOID: 'Annulé', REFUNDED: 'Remboursé' };
    return rows.map((p) => ({
      receiptNumber: p.receiptNumber,
      paidAt: p.paidAt.toISOString().slice(0, 10),
      student: `${p.student.firstName} ${p.student.lastName}`,
      matricule: p.student.matricule,
      subject: p.enrollment?.group?.subject?.name || '',
      amount: Number(p.amount),
      method: p.method,
      sessionsCredited: p.sessionsCredited,
      status: ST[p.status] || p.status,
    }));
  }

  // ---------- record payment ----------

  async recordPayment(
    schoolId: string,
    actorId: string,
    dto: { studentId: string; enrollmentId?: string; amount: number; method: PaymentMethod },
  ) {
    if (dto.amount <= 0) throw new BadRequestException('Le montant doit être positif.');
    const student = await this.prisma.student.findFirst({
      where: { id: dto.studentId, schoolId, deletedAt: null },
    });
    if (!student) throw new NotFoundException('Élève introuvable.');

    const payment = await this.prisma.$transaction(async (tx) => {
      let enrollment = null as any;
      if (dto.enrollmentId) {
        enrollment = await tx.enrollment.findFirst({
          where: { id: dto.enrollmentId, studentId: dto.studentId, deletedAt: null },
          include: { group: { include: { subject: true } } },
        });
        if (!enrollment) throw new NotFoundException('Inscription introuvable.');
      }

      // Session credits: amount / monthlyFee × (sessionsPerWeek × 4), floored.
      let credits = 0;
      if (enrollment) {
        const fee = Number(enrollment.monthlyFee);
        const perMonth = enrollment.group.sessionsPerWeek * 4;
        credits = fee > 0 ? Math.floor((dto.amount / fee) * perMonth) : 0;
        if (credits > 0) {
          await tx.enrollment.update({
            where: { id: enrollment.id },
            data: { sessionsRemaining: { increment: credits } },
          });
        }
      }

      const count = await tx.payment.count({ where: { schoolId } });
      const receiptNumber = `REC-${new Date().getFullYear()}-${String(count + 1).padStart(6, '0')}`;
      const p = await tx.payment.create({
        data: {
          schoolId,
          studentId: dto.studentId,
          enrollmentId: dto.enrollmentId,
          amount: dto.amount,
          method: dto.method,
          receiptNumber,
          sessionsCredited: credits,
          receivedById: actorId,
          createdBy: actorId,
        },
      });
      await this.students.recomputeRollups(tx, dto.studentId);
      return p;
    });

    this.audit.log({
      schoolId, actorId, action: 'payment.record', entityType: 'Payment',
      entityId: payment.id, after: dto,
    });
    this.notify.emit({
      schoolId, type: 'payment.received', tone: 'SUCCESS', icon: 'wallet',
      title: 'Paiement reçu',
      body: `${student.firstName} ${student.lastName} — ${dto.amount.toLocaleString('fr-FR')} DA`,
      entityType: 'Payment', entityId: payment.id,
    });
    return {
      id: payment.id,
      receiptNumber: payment.receiptNumber,
      amount: Number(payment.amount),
      sessionsCredited: payment.sessionsCredited,
    };
  }

  async voidPayment(schoolId: string, actorId: string, id: string) {
    const payment = await this.prisma.payment.findFirst({ where: { id, schoolId, deletedAt: null } });
    if (!payment) throw new NotFoundException('Paiement introuvable.');
    if (payment.status !== 'COMPLETED') throw new BadRequestException('Paiement déjà annulé.');
    await this.prisma.$transaction(async (tx) => {
      await tx.payment.update({ where: { id }, data: { status: 'VOID', updatedBy: actorId } });
      if (payment.enrollmentId && payment.sessionsCredited > 0) {
        await tx.enrollment.update({
          where: { id: payment.enrollmentId },
          data: { sessionsRemaining: { decrement: payment.sessionsCredited } },
        });
      }
      await this.students.recomputeRollups(tx, payment.studentId);
    });
    this.audit.log({ schoolId, actorId, action: 'payment.void', entityType: 'Payment', entityId: id, before: payment });
    return { ok: true };
  }

  // ---------- payroll ----------

  /** Payroll = revenue collected in the period from each teacher's subjects × their revenue share %. */
  async payroll(schoolId: string, period?: string) {
    const [yearStr, monthStr] = (period || '').split('-');
    const now = new Date();
    const year = Number(yearStr) || now.getFullYear();
    const month = Number(monthStr) ? Number(monthStr) - 1 : now.getMonth();
    const from = new Date(year, month, 1);
    const to = new Date(year, month + 1, 1);

    const teachers = await this.prisma.teacher.findMany({
      where: { schoolId, deletedAt: null },
      orderBy: { lastName: 'asc' },
    });

    // Revenue collected this period, attributed to the head teacher of the subject each payment was for.
    const payments = await this.prisma.payment.findMany({
      where: { schoolId, status: 'COMPLETED', deletedAt: null, paidAt: { gte: from, lt: to } },
      include: { enrollment: { include: { group: { include: { subject: true } } } } },
    });
    const revenueByTeacher = new Map<string, number>();
    for (const p of payments) {
      const headId = p.enrollment?.group?.subject?.headTeacherId;
      if (!headId) continue;
      revenueByTeacher.set(headId, (revenueByTeacher.get(headId) || 0) + Number(p.amount));
    }

    const entries = [] as any[];
    for (const t of teachers) {
      const sessions = await this.prisma.classSession.count({
        where: { schoolId, teacherId: t.id, deletedAt: null, status: 'DONE', date: { gte: from, lt: to } },
      });
      const studentCount = await this.prisma.enrollment.count({
        where: {
          schoolId, status: 'ACTIVE', deletedAt: null,
          group: { subject: { headTeacherId: t.id } },
        },
      });
      const revenueBase = revenueByTeacher.get(t.id) || 0;
      const sharePct = Number(t.revenueSharePct);
      const gross = Math.round((revenueBase * sharePct) / 100);
      const entry = await this.prisma.payrollEntry.upsert({
        where: { teacherId_periodYear_periodMonth: { teacherId: t.id, periodYear: year, periodMonth: month + 1 } },
        update: { sessionsCount: sessions, revenueBase, revenueSharePct: sharePct, grossAmount: gross },
        create: {
          schoolId, teacherId: t.id, periodYear: year, periodMonth: month + 1,
          sessionsCount: sessions, revenueBase, revenueSharePct: sharePct, grossAmount: gross,
        },
      });
      entries.push({
        id: entry.id,
        teacherId: t.id,
        name: `${t.title || ''} ${t.firstName} ${t.lastName}`.trim(),
        specialty: t.specialty,
        color: t.color,
        students: studentCount,
        sessions,
        revenueBase,
        revenueSharePct: sharePct,
        salary: entry.status === 'PAID' ? Number(entry.grossAmount) : gross,
        status: entry.status,
        paidAt: entry.paidAt,
      });
    }
    const totalPayroll = entries.reduce((s, e) => s + e.salary, 0);
    const totalRevenue = entries.reduce((s, e) => s + e.revenueBase, 0);
    return { period: `${year}-${String(month + 1).padStart(2, '0')}`, totalRevenue, entries, totalPayroll };
  }

  async payEntry(schoolId: string, actorId: string, entryId: string) {
    const entry = await this.prisma.payrollEntry.findFirst({ where: { id: entryId, schoolId, deletedAt: null } });
    if (!entry) throw new NotFoundException('Fiche de paie introuvable.');
    const updated = await this.prisma.payrollEntry.update({
      where: { id: entryId },
      data: { status: 'PAID', paidAt: new Date(), updatedBy: actorId },
    });
    this.audit.log({ schoolId, actorId, action: 'payroll.pay', entityType: 'PayrollEntry', entityId: entryId });
    return updated;
  }

  // ---------- forecast ----------

  async forecast(schoolId: string) {
    const { series, kpis } = await this.overview(schoolId, '12m');
    const nonEmpty = series.filter((s) => s.collected > 0);
    const avg = nonEmpty.length
      ? nonEmpty.reduce((s, m) => s + m.collected, 0) / nonEmpty.length
      : kpis.billedMonth * 0.9;
    const projected = series.map((s) => ({ ...s }));
    // project two future months at 90% recovery of billed
    const lastDate = new Date();
    for (let i = 1; i <= 2; i++) {
      const d = new Date(lastDate.getFullYear(), lastDate.getMonth() + i, 1);
      projected.push({
        m: MONTHS_FR[d.getMonth()], year: d.getFullYear(), month: d.getMonth(),
        collected: Math.round(kpis.billedMonth * 0.9), billed: kpis.billedMonth,
      });
    }
    const yearTotal = (rate: number) => Math.round(avg * 10 + kpis.billedMonth * 2 * rate);
    const collectedSoFar = series.reduce((s, m) => s + m.collected, 0);
    const half = Math.floor(nonEmpty.length / 2) || 1;
    const firstHalf = nonEmpty.slice(0, half).reduce((s, m) => s + m.collected, 0) / half;
    const secondHalf = nonEmpty.slice(half).reduce((s, m) => s + m.collected, 0) / Math.max(1, nonEmpty.length - half);
    const growth = firstHalf > 0 ? Math.round(((secondHalf - firstHalf) / firstHalf) * 1000) / 10 : 0;
    return {
      projected,
      yearEndProjection: yearTotal(0.9),
      atRiskReceivables: kpis.outstanding,
      quarterlyGrowth: growth,
      collectedSoFar,
      scenarios: [
        { name: 'Optimiste', label: '95% recouvrement', value: yearTotal(0.95), tone: 'success' },
        { name: 'Réaliste', label: '90% recouvrement', value: yearTotal(0.9), tone: 'primary' },
        { name: 'Prudent', label: '80% recouvrement', value: yearTotal(0.8), tone: 'warning' },
      ],
    };
  }
}
