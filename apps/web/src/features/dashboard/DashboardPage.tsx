import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  Avatar, Badge, Button, Card, KpiCard, KpiSkeleton, PageHeader, Progress, SectionTitle,
} from '../../components/ui';
import { Icon } from '../../components/Icon';
import { get } from '../../lib/api';
import { keys } from '../../lib/queryClient';
import { fmtInt, money, moneyK, timeAgo } from '../../lib/utils';
import { useAuth } from '../../stores/auth';

interface Dash {
  kpis: { students: number; activeGroups: number; teachers: number; collectedMonth: number; billedMonth: number; outstanding: number; unpaid: number; partial: number; attendanceRate: number };
  todaySessions: { id: string; from: string; to: string; status: string; attendanceMarked: boolean; groupName: string; subjectName: string; subjectColor: string; teacherName: string; roomCode: string; present: number; total: number; alerts: number }[];
  alerts: { studentId: string; name: string; reason: string; subject: string; severity: string }[];
  revenue: { m: string; collected: number; billed: number }[];
  activity: { id: string; icon: string; tone: string; title: string; body: string; at: string }[];
  rooms: { occupied: number; total: number; capacityUsed: number; capacityTotal: number; teachersPresent: number; teachersTotal: number };
}

const STATUS_TONE: Record<string, string> = { ONGOING: 'success', SCHEDULED: 'info', DONE: 'neutral' };

function RevenueChart({ data }: { data: { m: string; collected: number; billed: number }[] }) {
  const { t } = useTranslation();
  if (!data.length) return null;
  const w = 600, h = 150, pad = 6;
  const max = Math.max(...data.map((d) => Math.max(d.collected, d.billed)), 1);
  const x = (i: number) => (i / Math.max(1, data.length - 1)) * (w - pad * 2) + pad;
  const y = (v: number) => h - pad - (v / max) * (h - pad * 2);
  const line = (key: 'collected' | 'billed') => data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(' ');
  const area = `${line('collected')} L${x(data.length - 1)},${h - pad} L${x(0)},${h - pad} Z`;
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height: 160 }} preserveAspectRatio="none">
        <defs>
          <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--c-primary)" stopOpacity="0.18" />
            <stop offset="1" stopColor="var(--c-primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#rev)" />
        <path d={line('billed')} fill="none" stroke="var(--c-border-strong)" strokeWidth="1.5" strokeDasharray="4 4" />
        <path d={line('collected')} fill="none" stroke="var(--c-primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="flex items-center justify-between mt-2 px-1">
        {data.map((d, i) => <span key={i} className="text-[10.5px] text-subtle">{d.m}</span>)}
      </div>
      <div className="flex items-center gap-4 mt-3 text-[12px]">
        <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 rounded bg-primary" /> {t('dashboard.collected')}</span>
        <span className="flex items-center gap-1.5 text-muted"><span className="w-3 h-0.5 rounded" style={{ background: 'var(--c-border-strong)' }} /> {t('dashboard.billed')}</span>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const schoolId = useAuth((s) => s.activeSchoolId)!;
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({
    queryKey: keys.dashboard(schoolId),
    queryFn: () => get<Dash>('/dashboard'),
    refetchInterval: 60_000,
  });

  return (
    <div>
      <PageHeader title={t('pages.dashboard.title')} subtitle={t('pages.dashboard.subtitle')} />

      {isLoading || !data ? (
        <KpiSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <KpiCard label={t('dashboard.enrolledStudents')} value={fmtInt(data.kpis.students)} icon="users" foot={t('dashboard.activeGroups', { count: data.kpis.activeGroups })} />
          <KpiCard label={t('dashboard.collectedMonth')} value={moneyK(data.kpis.collectedMonth)} icon="wallet" spark={data.revenue.map((r) => r.collected)} sparkColor="var(--c-success)" foot={t('dashboard.billedSuffix', { amount: moneyK(data.kpis.billedMonth) })} />
          <KpiCard label={t('dashboard.attendanceRate')} value={`${data.kpis.attendanceRate}%`} icon="clipboard-check" foot={t('dashboard.last7days')} />
          <KpiCard label={t('dashboard.outstanding')} value={money(data.kpis.outstanding)} icon="alert-circle" foot={t('dashboard.unpaidPartial', { unpaid: data.kpis.unpaid, partial: data.kpis.partial })} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
        <div className="lg:col-span-2 flex flex-col gap-4">
          {/* today planning */}
          <Card>
            <SectionTitle icon="calendar-days" title={t('dashboard.todayPlanning')} subtitle={t('dashboard.todayPlanningSub')}
              action={<Button size="sm" variant="ghost" iconRight="arrow-right" onClick={() => navigate('/schedule')}>{t('dashboard.schedule')}</Button>} />
            <div className="flex flex-col gap-1.5">
              {data?.todaySessions.length === 0 && <p className="text-[13px] text-muted py-4 text-center">{t('dashboard.noSessionsToday')}</p>}
              {data?.todaySessions.map((s) => (
                <button key={s.id} onClick={() => navigate('/attendance')} className="flex items-center gap-3 p-2.5 rounded-[var(--r-md)] hover:bg-surface2 transition-colors text-left">
                  <div className="flex flex-col items-center justify-center w-14 flex-shrink-0">
                    <span className="text-[13px] font-semibold tnum text-fg">{s.from}</span>
                    <span className="text-[11px] text-subtle tnum">{s.to}</span>
                  </div>
                  <span className="w-1 h-9 rounded-full flex-shrink-0" style={{ background: s.subjectColor || 'var(--c-primary)' }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[13.5px] font-medium text-fg truncate">{s.subjectName} · {s.groupName}</p>
                    <p className="text-[12px] text-muted truncate">{s.teacherName} · {t('dashboard.room')} {s.roomCode}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {s.attendanceMarked && <span className="text-[12px] text-muted tnum">{s.present}/{s.total}</span>}
                    <Badge tone={STATUS_TONE[s.status]} dot>{t(`sessionStatus.${s.status}`)}</Badge>
                  </div>
                </button>
              ))}
            </div>
          </Card>

          {/* revenue */}
          <Card>
            <SectionTitle icon="bar-chart" title={t('dashboard.revenue')} subtitle={t('dashboard.collectedVsBilled')} />
            {data && <RevenueChart data={data.revenue} />}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          {/* alerts */}
          <Card>
            <SectionTitle icon="alert-triangle" title={t('dashboard.alerts')} subtitle={t('dashboard.alertsSub')} />
            <div className="flex flex-col gap-1">
              {data?.alerts.length === 0 && <p className="text-[13px] text-muted py-3 text-center">{t('dashboard.noAlerts')}</p>}
              {data?.alerts.map((a, i) => (
                <button key={i} onClick={() => navigate(`/students/${a.studentId}`)} className="flex items-center gap-2.5 p-2 rounded-[var(--r-md)] hover:bg-surface2 text-left">
                  <Avatar name={a.name} size={30} color={a.severity === 'danger' ? '#ef4444' : '#f59e0b'} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-fg truncate">{a.name}</p>
                    <p className={`text-[12px] truncate ${a.severity === 'danger' ? 'text-danger' : 'text-warning'}`}>{a.reason}{a.subject ? ` · ${a.subject}` : ''}</p>
                  </div>
                </button>
              ))}
            </div>
          </Card>

          {/* room occupancy */}
          {data && (
            <Card>
              <SectionTitle icon="door-open" title={t('dashboard.occupancy')} />
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between text-[12.5px] mb-1.5"><span className="text-muted">{t('dashboard.roomsOccupied')}</span><span className="font-semibold tnum">{data.rooms.occupied}/{data.rooms.total}</span></div>
                  <Progress value={data.rooms.occupied} max={data.rooms.total || 1} />
                </div>
                <div>
                  <div className="flex items-center justify-between text-[12.5px] mb-1.5"><span className="text-muted">{t('dashboard.capacityUsed')}</span><span className="font-semibold tnum">{data.rooms.capacityUsed}/{data.rooms.capacityTotal}</span></div>
                  <Progress value={data.rooms.capacityUsed} max={data.rooms.capacityTotal || 1} tone="info" />
                </div>
                <div>
                  <div className="flex items-center justify-between text-[12.5px] mb-1.5"><span className="text-muted">{t('dashboard.teachersPresent')}</span><span className="font-semibold tnum">{data.rooms.teachersPresent}/{data.rooms.teachersTotal}</span></div>
                  <Progress value={data.rooms.teachersPresent} max={data.rooms.teachersTotal || 1} tone="success" />
                </div>
              </div>
            </Card>
          )}

          {/* activity */}
          <Card>
            <SectionTitle icon="activity" title={t('dashboard.recentActivity')} />
            <div className="flex flex-col gap-2.5">
              {data?.activity.length === 0 && <p className="text-[13px] text-muted py-2 text-center">{t('dashboard.noActivity')}</p>}
              {data?.activity.map((a) => (
                <div key={a.id} className="flex items-start gap-2.5">
                  <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full flex-shrink-0 badge-${(a.tone || 'neutral').toLowerCase()}`}><Icon name={a.icon || 'bell'} size={13} /></span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12.5px] font-medium text-fg leading-snug">{a.title}</p>
                    <p className="text-[11.5px] text-muted truncate">{a.body}</p>
                    <p className="text-[10.5px] text-subtle mt-0.5">{timeAgo(a.at)}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
