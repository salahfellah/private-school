import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Card, EmptyState, PageLoader, PaymentBadge } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { getWithMeta } from '../../lib/api';
import { fmtDate, methodLabel, money } from '../../lib/utils';
import { StudentSwitcher } from './StudentSwitcher';
import { usePortal } from './usePortal';

interface Payment { id: string; amount: number; method: string; status: string; paidAt: string; receiptNumber: string; subjectName: string }

export default function PortalPayments() {
  const { selectedId } = usePortal();
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({
    queryKey: ['portal', 'payments', selectedId],
    queryFn: () => getWithMeta<Payment[]>(`/portal/students/${selectedId}/payments`),
    enabled: !!selectedId,
  });

  if (isLoading) return <PageLoader />;
  const rows = data?.data || [];

  return (
    <div>
      <StudentSwitcher />
      {!rows.length ? <Card><EmptyState icon="wallet" title={t('portal.noPayments')} body={t('portal.noPaymentsBody')} /></Card> : (
        <Card pad={false} className="overflow-hidden">
          <div className="flex flex-col">
            {rows.map((p) => (
              <div key={p.id} className="flex items-center gap-3 px-4 py-3 border-b border-border last:border-0">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-success-weak text-success flex-shrink-0"><Icon name="wallet" size={16} /></span>
                <div className="flex-1 min-w-0"><p className="text-[13.5px] font-medium text-fg">{money(p.amount)}</p><p className="text-[12px] text-muted">{p.subjectName} · {methodLabel(p.method)} · {p.receiptNumber}</p></div>
                <div className="text-right"><p className="text-[12px] text-subtle">{fmtDate(p.paidAt)}</p><PaymentBadge status={p.status} /></div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
