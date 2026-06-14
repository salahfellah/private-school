import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Avatar, Badge, Button, Card, InfoChip, PageLoader, PaymentBadge, Progress,
  SectionTitle, StatRow, Tabs, toast,
} from '../../components/ui';
import { Icon } from '../../components/Icon';
import { apiErrorMessage, get, getWithMeta, post } from '../../lib/api';
import { keys } from '../../lib/queryClient';
import { fmtDate, methodLabel, money, timeAgo } from '../../lib/utils';
import { useAuth, useCan } from '../../stores/auth';
import { P } from '../../lib/permissions';
import { StudentFormModal } from './StudentFormModal';
import { PaymentFormModal } from '../finance/PaymentFormModal';

const ATT_TONE: Record<string, string> = { PRESENT: 'success', LATE: 'warning', ABSENT: 'danger', EXCUSED: 'info' };

export default function StudentProfilePage() {
  const { id = '' } = useParams();
  const schoolId = useAuth((s) => s.activeSchoolId)!;
  const navigate = useNavigate();
  const can = useCan();
  const { t } = useTranslation();
  const [tab, setTab] = useState('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);

  const { data: s, isLoading } = useQuery({
    queryKey: keys.students.detail(schoolId, id),
    queryFn: () => get<any>(`/students/${id}`),
  });

  const remind = async () => {
    try { await post(`/students/${id}/reminders`); toast(t('students.profile.reminderSent')); }
    catch (e) { toast(apiErrorMessage(e), 'danger'); }
  };

  if (isLoading || !s) return <PageLoader />;
  const active = (s.enrollments || []).filter((e: any) => e.status === 'ACTIVE');

  return (
    <div>
      <button onClick={() => navigate('/students')} className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-fg mb-4">
        <Icon name="arrow-left" size={15} /> {t('students.profile.back')}
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* identity */}
        <Card className="lg:col-span-1 h-fit">
          <div className="flex flex-col items-center text-center pb-4 border-b border-border">
            <Avatar name={`${s.firstName} ${s.lastName}`} color={s.color} size={72} />
            <h2 className="text-[18px] font-semibold text-fg mt-3">{s.firstName} {s.lastName}</h2>
            <p className="text-[12.5px] text-subtle">{s.matricule}</p>
            <div className="flex items-center gap-2 mt-2.5">
              <Badge tone="neutral">{s.level}</Badge>
              <PaymentBadge status={s.paymentStatus} />
            </div>
          </div>
          <div className="py-4 space-y-2 border-b border-border">
            {s.email && <div className="flex items-center justify-between"><InfoChip icon="mail">{t('students.profile.email')}</InfoChip><span className="text-[12.5px] text-fg truncate ml-2">{s.email}</span></div>}
            {s.phone && <div className="flex items-center justify-between"><InfoChip icon="phone">{t('students.profile.phone')}</InfoChip><span className="text-[12.5px] text-fg">{s.phone}</span></div>}
            {s.parentPhone && <div className="flex items-center justify-between"><InfoChip icon="users">{t('students.profile.parent')}</InfoChip><span className="text-[12.5px] text-fg">{s.parentPhone}</span></div>}
          </div>
          <div className="py-4 space-y-1">
            <StatRow label={t('students.profile.monthlyTotal')} value={money(s.monthlyTotal)} />
            <StatRow label={t('students.profile.paidThisMonth')} value={money(s.paidThisMonth)} tone="success" />
            <StatRow label={t('students.profile.outstanding')} value={money(s.outstanding)} tone={s.outstanding > 0 ? 'danger' : undefined} />
          </div>
          <div className="flex items-center gap-2 pt-3">
            {can(P.FINANCE_PAYMENTS_RECORD) && <Button variant="primary" icon="wallet" className="flex-1 justify-center" onClick={() => setPayOpen(true)}>{t('students.profile.payment')}</Button>}
            {can(P.STUDENTS_UPDATE) && <Button variant="secondary" icon="edit" onClick={() => setEditOpen(true)}>{t('common.edit')}</Button>}
            {can(P.STUDENTS_REMIND) && <Button variant="ghost" icon="send" onClick={remind} aria-label={t('students.remind')} />}
          </div>
        </Card>

        {/* tabs */}
        <div className="lg:col-span-2">
          <Card pad={false}>
            <div className="px-4 pt-2"><Tabs value={tab} onChange={setTab} tabs={[
              { id: 'overview', label: t('students.profile.tabs.overview'), icon: 'user' },
              { id: 'payments', label: t('students.profile.tabs.payments'), icon: 'wallet' },
              { id: 'attendance', label: t('students.profile.tabs.attendance'), icon: 'clipboard-check' },
              { id: 'timeline', label: t('students.profile.tabs.timeline'), icon: 'history' },
            ]} /></div>
            <div className="p-5">
              {tab === 'overview' && (
                <div>
                  <SectionTitle title={t('students.profile.enrolledGroups')} subtitle={t('students.profile.activeEnrollments', { count: active.length })} />
                  <div className="flex flex-col gap-2">
                    {active.length === 0 && <p className="text-[13px] text-muted">{t('students.profile.noActiveGroup')}</p>}
                    {active.map((e: any) => (
                      <div key={e.id} className="flex items-center gap-3 p-3 rounded-[var(--r-md)] border border-border">
                        <span className="w-1.5 h-9 rounded-full" style={{ background: e.subjectColor }} />
                        <div className="flex-1 min-w-0"><p className="text-[13.5px] font-medium text-fg">{e.subjectName} · {e.groupName}</p><p className="text-[12px] text-muted">{money(e.monthlyFee)} {t('students.profile.perMonth')}</p></div>
                        <div className="text-right">
                          <p className="text-[12px] text-muted">{t('students.profile.sessionsRemaining')}</p>
                          <p className={`text-[14px] font-semibold tnum ${e.sessionsRemaining <= 1 ? 'text-danger' : 'text-fg'}`}>{e.sessionsRemaining}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {tab === 'payments' && <PaymentsTab studentId={id} />}
              {tab === 'attendance' && <AttendanceTab studentId={id} />}
              {tab === 'timeline' && <TimelineTab studentId={id} />}
            </div>
          </Card>
        </div>
      </div>

      <StudentFormModal open={editOpen} onClose={() => setEditOpen(false)} student={s} />
      <PaymentFormModal open={payOpen} onClose={() => setPayOpen(false)} presetStudentId={id} />
    </div>
  );
}

function PaymentsTab({ studentId }: { studentId: string }) {
  const schoolId = useAuth((s) => s.activeSchoolId)!;
  const { t } = useTranslation();
  const { data } = useQuery({
    queryKey: keys.students.payments(schoolId, studentId),
    queryFn: () => getWithMeta<{ id: string; amount: number; method: string; status: string; paidAt: string; receiptNumber: string; subjectName: string; sessionsCredited: number }[]>(`/students/${studentId}/payments`),
  });
  const rows = data?.data || [];
  if (!rows.length) return <p className="text-[13px] text-muted py-4 text-center">{t('students.profile.noPayments')}</p>;
  return (
    <div className="flex flex-col gap-1.5">
      {rows.map((p) => (
        <div key={p.id} className="flex items-center gap-3 p-2.5 rounded-[var(--r-md)] hover:bg-surface2">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-success-weak text-success flex-shrink-0"><Icon name="wallet" size={16} /></span>
          <div className="flex-1 min-w-0"><p className="text-[13.5px] font-medium text-fg">{money(p.amount)}</p><p className="text-[12px] text-muted">{p.subjectName} · {methodLabel(p.method)} · {p.receiptNumber}</p></div>
          <div className="text-right"><p className="text-[12px] text-subtle">{fmtDate(p.paidAt)}</p><PaymentBadge status={p.status} /></div>
        </div>
      ))}
    </div>
  );
}

function AttendanceTab({ studentId }: { studentId: string }) {
  const schoolId = useAuth((s) => s.activeSchoolId)!;
  const { t } = useTranslation();
  const { data } = useQuery({
    queryKey: keys.students.attendance(schoolId, studentId),
    queryFn: () => getWithMeta<{ items: { id: string; status: string; date: string; subjectName: string; groupName: string }[]; stats: { total: number; present: number; absent: number; rate: number } }>(`/students/${studentId}/attendance`),
  });
  const items = data?.data.items || [];
  const stats = data?.data.stats;
  return (
    <div>
      {stats && (
        <div className="mb-4">
          <div className="flex items-center justify-between text-[13px] mb-2"><span className="text-muted">{t('students.profile.presenceRate')}</span><span className="font-semibold tnum">{stats.rate}% · {stats.present}/{stats.total}</span></div>
          <Progress value={stats.rate} tone={stats.rate >= 80 ? 'success' : stats.rate >= 60 ? 'warning' : 'danger'} />
        </div>
      )}
      {items.length === 0 ? <p className="text-[13px] text-muted py-4 text-center">{t('students.profile.noRecords')}</p> : (
        <div className="flex flex-col gap-1">
          {items.map((a) => (
            <div key={a.id} className="flex items-center gap-3 p-2.5 rounded-[var(--r-md)] hover:bg-surface2">
              <div className="flex-1 min-w-0"><p className="text-[13px] font-medium text-fg">{a.subjectName} · {a.groupName}</p><p className="text-[12px] text-subtle">{fmtDate(a.date)}</p></div>
              <Badge tone={ATT_TONE[a.status]} dot>{t(`students.profile.attMarks.${a.status}`, { defaultValue: a.status })}</Badge>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TimelineTab({ studentId }: { studentId: string }) {
  const schoolId = useAuth((s) => s.activeSchoolId)!;
  const { t } = useTranslation();
  const { data } = useQuery({
    queryKey: keys.students.timeline(schoolId, studentId),
    queryFn: () => get<{ icon: string; tone: string; title: string; body: string; at: string }[]>(`/students/${studentId}/timeline`),
  });
  const events = data || [];
  if (!events.length) return <p className="text-[13px] text-muted py-4 text-center">{t('students.profile.noEvents')}</p>;
  return (
    <div className="flex flex-col gap-3.5 pl-1">
      {events.map((e, i) => (
        <div key={i} className="flex items-start gap-3">
          <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full flex-shrink-0 badge-${e.tone}`}><Icon name={e.icon} size={14} /></span>
          <div className="flex-1 min-w-0"><p className="text-[13px] font-medium text-fg">{e.title}</p><p className="text-[12px] text-muted">{e.body}</p><p className="text-[11px] text-subtle mt-0.5">{timeAgo(e.at)}</p></div>
        </div>
      ))}
    </div>
  );
}
