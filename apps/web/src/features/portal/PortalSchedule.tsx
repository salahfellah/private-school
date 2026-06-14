import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Card, EmptyState, PageLoader } from '../../components/ui';
import { get } from '../../lib/api';
import { dayName, fmtHour } from '../../lib/utils';
import { StudentSwitcher } from './StudentSwitcher';
import { usePortal } from './usePortal';

interface Slot { id: string; dayOfWeek: number; startMin: number; endMin: number; groupName: string; subjectName: string; subjectColor: string; teacherName: string; roomCode: string }
const DAY_INDEXES = [0, 1, 2, 3, 4, 5, 6];

export default function PortalSchedule() {
  const { selectedId } = usePortal();
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({
    queryKey: ['portal', 'schedule', selectedId],
    queryFn: () => get<Slot[]>(`/portal/students/${selectedId}/schedule`),
    enabled: !!selectedId,
  });

  if (isLoading) return <PageLoader />;
  const slots = data || [];

  return (
    <div>
      <StudentSwitcher />
      {!slots.length ? <Card><EmptyState icon="calendar-days" title={t('portal.noSessions')} body={t('portal.noSessionsBody')} /></Card> : (
        <div className="flex flex-col gap-4">
          {DAY_INDEXES.map((di) => {
            const daySlots = slots.filter((s) => s.dayOfWeek === di).sort((a, b) => a.startMin - b.startMin);
            if (!daySlots.length) return null;
            return (
              <div key={di}>
                <p className="text-[13px] font-semibold text-fg mb-2">{dayName(di)}</p>
                <div className="flex flex-col gap-2">
                  {daySlots.map((s) => (
                    <Card key={s.id} className="flex items-center gap-3" pad={false} style={{ padding: 12 }}>
                      <div className="flex flex-col items-center w-14 flex-shrink-0"><span className="text-[13px] font-semibold tnum">{fmtHour(s.startMin)}</span><span className="text-[11px] text-subtle tnum">{fmtHour(s.endMin)}</span></div>
                      <span className="w-1 h-9 rounded-full" style={{ background: s.subjectColor }} />
                      <div className="flex-1 min-w-0"><p className="text-[13.5px] font-medium text-fg truncate">{s.subjectName} · {s.groupName}</p><p className="text-[12px] text-muted truncate">{s.teacherName} · {t('portal.room', { code: s.roomCode })}</p></div>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
