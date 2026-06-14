import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Avatar, Badge, Button, Card, EmptyState, KpiCard, PageHeader, PaymentBadge, Progress,
  SectionTitle, Tabs, TableSkeleton, toast,
} from '../../components/ui';
import { Icon } from '../../components/Icon';
import { apiErrorMessage, downloadFile, get, getWithMeta, post } from '../../lib/api';
import { keys } from '../../lib/queryClient';
import { fmtDate, methodLabel, money, moneyK } from '../../lib/utils';
import { useAuth, useCan } from '../../stores/auth';
import { P } from '../../lib/permissions';
import { PaymentFormModal } from './PaymentFormModal';

interface Overview { kpis: { collectedMonth: number; billedMonth: number; outstanding: number; unpaidCount: number; partialCount: number; recoveryRate: number }; series: { m: string; collected: number; billed: number }[]; bySubject: { name: string; color: string; revenue: number }[] }

function MiniRevenueChart({ data }: { data: { m: string; collected: number; billed: number }[] }) {
  if (!data.length) return null;
  const w = 600, h = 140, pad = 6;
  const max = Math.max(...data.map((d) => Math.max(d.collected, d.billed)), 1);
  const x = (i: number) => (i / Math.max(1, data.length - 1)) * (w - pad * 2) + pad;
  const y = (v: number) => h - pad - (v / max) * (h - pad * 2);
  const line = (k: 'collected' | 'billed') => data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[k]).toFixed(1)}`).join(' ');
  const area = `${line('collected')} L${x(data.length - 1)},${h - pad} L${x(0)},${h - pad} Z`;
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height: 150 }} preserveAspectRatio="none">
        <defs><linearGradient id="fin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--c-primary)" stopOpacity="0.18" /><stop offset="1" stopColor="var(--c-primary)" stopOpacity="0" /></linearGradient></defs>
        <path d={area} fill="url(#fin)" />
        <path d={line('billed')} fill="none" stroke="var(--c-border-strong)" strokeWidth="1.5" strokeDasharray="4 4" />
        <path d={line('collected')} fill="none" stroke="var(--c-primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="flex items-center justify-between mt-2 px-1">{data.map((d, i) => <span key={i} className="text-[10.5px] text-subtle">{d.m}</span>)}</div>
    </div>
  );
}

export default function FinancePage() {
  const schoolId = useAuth((s) => s.activeSchoolId)!;
  const can = useCan();
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState('overview');
  const [payOpen, setPayOpen] = useState(false);

  useEffect(() => {
    if (params.get('new') === '1') { setPayOpen(true); params.delete('new'); setParams(params, { replace: true }); }
  }, [params]);

  const tabs = [{ id: 'overview', label: t('finance.tabs.overview'), icon: 'bar-chart' }];
  if (can(P.FINANCE_PAYROLL_READ)) tabs.push({ id: 'payroll', label: t('finance.tabs.payroll'), icon: 'users' });
  if (can(P.FINANCE_FORECAST_READ)) tabs.push({ id: 'forecast', label: t('finance.tabs.forecast'), icon: 'trending-up' });

  return (
    <div>
      <PageHeader title={t('pages.finance.title')} subtitle={t('pages.finance.subtitle')}
        actions={<>
          {can(P.FINANCE_EXPORT) && <Button variant="secondary" icon="download" onClick={() => downloadFile('/finance/transactions/export', 'transactions.csv').catch((e) => toast(apiErrorMessage(e), 'danger'))}>{t('common.export')}</Button>}
          {can(P.FINANCE_PAYMENTS_RECORD) && <Button variant="primary" icon="wallet" onClick={() => setPayOpen(true)}>{t('finance.record')}</Button>}
        </>} />

      <div className="mb-4"><Tabs value={tab} onChange={setTab} tabs={tabs} /></div>

      {tab === 'overview' && <OverviewTab schoolId={schoolId} />}
      {tab === 'payroll' && <PayrollTab schoolId={schoolId} canPay={can(P.FINANCE_PAYROLL_PAY)} />}
      {tab === 'forecast' && <ForecastTab schoolId={schoolId} />}

      <PaymentFormModal open={payOpen} onClose={() => setPayOpen(false)} />
    </div>
  );
}

function OverviewTab({ schoolId }: { schoolId: string }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: keys.finance.overview(schoolId, '6m'), queryFn: () => get<Overview>('/finance/overview', { range: '6m' }) });
  const { data: tx } = useQuery({ queryKey: keys.finance.transactions(schoolId, { page: 1 }), queryFn: () => getWithMeta<any[]>('/finance/transactions', { page: 1, limit: 8 }) });

  if (isLoading || !data) return <TableSkeleton rows={6} />;
  const maxSubject = Math.max(...data.bySubject.map((s) => s.revenue), 1);

  return (
    <div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
        <KpiCard label={t('finance.collectedMonth')} value={moneyK(data.kpis.collectedMonth)} icon="wallet" foot={t('finance.recoveryRate', { rate: data.kpis.recoveryRate })} />
        <KpiCard label={t('finance.billedMonth')} value={moneyK(data.kpis.billedMonth)} icon="receipt" />
        <KpiCard label={t('finance.outstanding')} value={money(data.kpis.outstanding)} icon="alert-circle" foot={t('finance.studentsCount', { count: data.kpis.unpaidCount })} />
        <KpiCard label={t('finance.partials')} value={data.kpis.partialCount} icon="circle-dollar" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <SectionTitle icon="bar-chart" title={t('finance.revenue')} subtitle={t('finance.revenueSub')} />
          <MiniRevenueChart data={data.series} />
        </Card>
        <Card>
          <SectionTitle icon="pie-chart" title={t('finance.bySubject')} />
          <div className="flex flex-col gap-3">
            {data.bySubject.length === 0 && <p className="text-[13px] text-muted">{t('finance.noRevenue')}</p>}
            {data.bySubject.slice(0, 6).map((s) => (
              <div key={s.name}>
                <div className="flex items-center justify-between text-[12.5px] mb-1"><span className="text-fg flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: s.color }} />{s.name}</span><span className="font-semibold tnum">{moneyK(s.revenue)}</span></div>
                <div className="w-full rounded-full overflow-hidden" style={{ height: 6, background: 'var(--c-surface-3)' }}><div className="h-full rounded-full" style={{ width: `${(s.revenue / maxSubject) * 100}%`, background: s.color }} /></div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card pad={false} className="mt-4 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <p className="text-[14px] font-semibold text-fg">{t('finance.recentTransactions')}</p>
        </div>
        {!tx?.data?.length ? <EmptyState icon="receipt" title={t('finance.noTransactions')} /> : (
          <table className="w-full text-[13px]">
            <tbody>
              {tx.data.map((p: any) => (
                <tr key={p.id} className="border-b border-border last:border-0 hover:bg-surface2 cursor-pointer" onClick={() => navigate(`/students/${p.studentId}`)}>
                  <td className="px-4 py-2.5"><div className="flex items-center gap-2.5"><Avatar name={p.studentName} color={p.studentColor} size={30} /><div><p className="font-medium text-fg">{p.studentName}</p><p className="text-[11.5px] text-subtle">{p.subjectName} · {p.receiptNumber}</p></div></div></td>
                  <td className="px-4 py-2.5 hidden sm:table-cell text-muted">{methodLabel(p.method)}</td>
                  <td className="px-4 py-2.5 text-right font-semibold tnum">{money(p.amount)}</td>
                  <td className="px-4 py-2.5"><PaymentBadge status={p.status} /></td>
                  <td className="px-4 py-2.5 text-right text-[12px] text-subtle hidden md:table-cell">{fmtDate(p.paidAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

function PayrollTab({ schoolId, canPay }: { schoolId: string; canPay: boolean }) {
  const qc = useQueryClient();
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: keys.finance.payroll(schoolId), queryFn: () => get<any>('/finance/payroll') });
  const pay = async (id: string) => {
    try { await post(`/finance/payroll/${id}/pay`); qc.invalidateQueries({ queryKey: keys.finance.payroll(schoolId) }); toast(t('finance.salaryPaid')); }
    catch (e) { toast(apiErrorMessage(e), 'danger'); }
  };
  if (isLoading || !data) return <TableSkeleton rows={6} />;
  return (
    <div>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 mb-4">
        <KpiCard label={t('finance.payrollMass')} value={moneyK(data.totalPayroll)} icon="wallet" foot={t('finance.payrollMassFoot')} />
        <KpiCard label={t('finance.collectedRevenue')} value={moneyK(data.totalRevenue)} icon="circle-dollar" foot={t('finance.collectedRevenueFoot')} />
        <KpiCard label={t('finance.period')} value={data.period} icon="calendar" />
      </div>
      <Card pad={false} className="overflow-hidden">
        <table className="w-full text-[13px]">
          <thead><tr className="bg-surface2 border-b border-border text-[11.5px] uppercase tracking-wide text-subtle">
            <th className="text-left px-4 py-2.5 font-semibold">{t('finance.thTeacher')}</th>
            <th className="text-right px-4 py-2.5 font-semibold hidden md:table-cell">{t('finance.thRevenue')}</th>
            <th className="text-right px-4 py-2.5 font-semibold hidden sm:table-cell">{t('finance.thShare')}</th>
            <th className="text-right px-4 py-2.5 font-semibold">{t('finance.thSalary')}</th>
            <th className="text-left px-4 py-2.5 font-semibold">{t('finance.thStatus')}</th>
            <th className="px-4 py-2.5" />
          </tr></thead>
          <tbody>
            {data.entries.map((e: any) => (
              <tr key={e.id} className="border-b border-border last:border-0">
                <td className="px-4 py-2.5"><div className="flex items-center gap-2.5"><Avatar name={e.name} color={e.color} size={30} /><div><p className="font-medium text-fg">{e.name}</p><p className="text-[11.5px] text-subtle">{e.specialty}</p></div></div></td>
                <td className="px-4 py-2.5 text-right tnum hidden md:table-cell text-muted">{money(e.revenueBase)}</td>
                <td className="px-4 py-2.5 text-right tnum hidden sm:table-cell">{e.revenueSharePct}%</td>
                <td className="px-4 py-2.5 text-right font-semibold tnum">{money(e.salary)}</td>
                <td className="px-4 py-2.5"><Badge tone={e.status === 'PAID' ? 'success' : 'warning'} dot>{e.status === 'PAID' ? t('finance.paid') : t('finance.pending')}</Badge></td>
                <td className="px-4 py-2.5 text-right">{canPay && e.status !== 'PAID' && e.salary > 0 && <Button size="sm" variant="secondary" icon="check" onClick={() => pay(e.id)}>{t('finance.pay')}</Button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function ForecastTab({ schoolId }: { schoolId: string }) {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: keys.finance.forecast(schoolId), queryFn: () => get<any>('/finance/forecast') });
  if (isLoading || !data) return <TableSkeleton rows={4} />;
  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-4">
        {data.scenarios.map((s: any) => (
          <Card key={s.name} className="card-hover">
            <div className="flex items-center justify-between"><p className="text-[13px] font-semibold text-fg">{s.name}</p><Badge tone={s.tone} dot>{s.label}</Badge></div>
            <p className="text-[24px] font-semibold tnum mt-2" style={{ color: `var(--c-${s.tone})` }}>{moneyK(s.value)}</p>
            <p className="text-[12px] text-subtle mt-1">{t('finance.annualProjection')}</p>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard label={t('finance.yearEndRealistic')} value={moneyK(data.yearEndProjection)} icon="trending-up" />
        <KpiCard label={t('finance.collectedSoFar')} value={moneyK(data.collectedSoFar)} icon="wallet" />
        <KpiCard label={t('finance.atRisk')} value={money(data.atRiskReceivables)} icon="alert-circle" />
        <KpiCard label={t('finance.quarterlyGrowth')} value={`${data.quarterlyGrowth > 0 ? '+' : ''}${data.quarterlyGrowth}%`} icon="bar-chart" delta={`${data.quarterlyGrowth}%`} deltaUp={data.quarterlyGrowth >= 0} />
      </div>
      <Card className="mt-4">
        <SectionTitle icon="trending-up" title={t('finance.projection')} subtitle={t('finance.projectionSub')} />
        <MiniRevenueChart data={data.projected} />
      </Card>
    </div>
  );
}
