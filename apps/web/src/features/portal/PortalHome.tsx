import { useTranslation } from 'react-i18next';
import { Avatar, Card, EmptyState, PaymentBadge, StatRow } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { money } from '../../lib/utils';
import { usePortal } from './usePortal';

export default function PortalHome() {
  const { students } = usePortal();
  const { t } = useTranslation();
  if (!students.length) return <Card><EmptyState icon="users" title={t('portal.noStudents')} body={t('portal.noStudentsBody')} /></Card>;

  return (
    <div className="flex flex-col gap-4">
      {students.map((s) => (
        <Card key={s.id}>
          <div className="flex items-center gap-3 pb-3.5 border-b border-border">
            <Avatar name={`${s.firstName} ${s.lastName}`} color={s.color} size={48} />
            <div className="flex-1 min-w-0">
              <p className="text-[16px] font-semibold text-fg">{s.firstName} {s.lastName}</p>
              <p className="text-[12.5px] text-subtle">{s.matricule} · {s.level}</p>
            </div>
            <PaymentBadge status={s.paymentStatus} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 py-3">
            <StatRow label={t('portal.monthlyFee')} value={money(s.monthlyTotal)} />
            <StatRow label={t('portal.paidThisMonth')} value={money(s.paidThisMonth)} tone="success" />
            <StatRow label={t('portal.outstanding')} value={money(s.outstanding)} tone={s.outstanding > 0 ? 'danger' : undefined} />
            <StatRow label={t('portal.activeGroups')} value={s.enrollments.length} />
          </div>
          {s.enrollments.length > 0 && (
            <div className="pt-2">
              <p className="text-[12px] font-semibold uppercase tracking-wide text-subtle mb-2">{t('portal.enrollments')}</p>
              <div className="flex flex-col gap-2">
                {s.enrollments.map((e) => (
                  <div key={e.id} className="flex items-center gap-3 p-2.5 rounded-[var(--r-md)] border border-border">
                    <span className="w-1.5 h-8 rounded-full" style={{ background: e.subjectColor }} />
                    <div className="flex-1 min-w-0"><p className="text-[13px] font-medium text-fg">{e.subjectName} · {e.groupName}</p><p className="text-[12px] text-muted">{t('portal.perMonth', { amount: money(e.monthlyFee) })}</p></div>
                    <div className="text-right">
                      <p className="text-[11px] text-muted flex items-center gap-1 justify-end"><Icon name="clipboard-check" size={12} />{t('portal.sessions')}</p>
                      <p className={`text-[14px] font-semibold tnum ${e.sessionsRemaining <= 1 ? 'text-danger' : 'text-fg'}`}>{e.sessionsRemaining}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}
