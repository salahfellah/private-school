import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Badge, Card, EmptyState, PageLoader, Progress } from '../../components/ui';
import { getWithMeta } from '../../lib/api';
import { fmtDate } from '../../lib/utils';
import { StudentSwitcher } from './StudentSwitcher';
import { usePortal } from './usePortal';

interface Item { id: string; status: string; date: string; subjectName: string; groupName: string }
interface Data { items: Item[]; stats: { total: number; present: number; absent: number; rate: number } }
const TONE: Record<string, string> = { PRESENT: 'success', LATE: 'warning', ABSENT: 'danger', EXCUSED: 'info' };

export default function PortalAttendance() {
  const { selectedId } = usePortal();
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({
    queryKey: ['portal', 'attendance', selectedId],
    queryFn: () => getWithMeta<Data>(`/portal/students/${selectedId}/attendance`),
    enabled: !!selectedId,
  });

  if (isLoading) return <PageLoader />;
  const items = data?.data.items || [];
  const stats = data?.data.stats;

  return (
    <div>
      <StudentSwitcher />
      {stats && (
        <Card className="mb-4">
          <div className="flex items-center justify-between text-[13px] mb-2"><span className="text-muted">{t('portal.attendanceRate')}</span><span className="font-semibold tnum">{stats.rate}% · {stats.present}/{stats.total}</span></div>
          <Progress value={stats.rate} tone={stats.rate >= 80 ? 'success' : stats.rate >= 60 ? 'warning' : 'danger'} />
        </Card>
      )}
      {!items.length ? <Card><EmptyState icon="clipboard-check" title={t('portal.noAttendance')} /></Card> : (
        <Card pad={false} className="overflow-hidden">
          {items.map((a) => (
            <div key={a.id} className="flex items-center gap-3 px-4 py-3 border-b border-border last:border-0">
              <div className="flex-1 min-w-0"><p className="text-[13px] font-medium text-fg">{a.subjectName} · {a.groupName}</p><p className="text-[12px] text-subtle">{fmtDate(a.date)}</p></div>
              <Badge tone={TONE[a.status]} dot>{t(`attendance.marks.${a.status}`)}</Badge>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
