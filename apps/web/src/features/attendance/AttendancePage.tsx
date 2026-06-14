import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Avatar, Badge, Button, Card, EmptyState, PageHeader, PageLoader, Progress, toast,
} from '../../components/ui';
import { Icon } from '../../components/Icon';
import { apiErrorMessage, get, put } from '../../lib/api';
import { keys } from '../../lib/queryClient';
import { useAuth, useCan } from '../../stores/auth';
import { P } from '../../lib/permissions';

interface Session { id: string; from: string; to: string; status: string; attendanceMarked: boolean; groupName: string; subjectName: string; subjectColor: string; teacherName: string; roomCode: string; present: number; total: number }
interface RosterItem { enrollmentId: string; studentId: string; firstName: string; lastName: string; matricule: string; color: string; sessionsRemaining: number; mark: string | null }
interface Roster { session: { id: string; groupName: string; subjectName: string; subjectColor: string; teacherName: string; roomCode: string; startMin: number; endMin: number }; roster: RosterItem[] }

const MARKS = [
  { value: 'PRESENT', label: 'Présent', tone: 'success', icon: 'check' },
  { value: 'LATE', label: 'Retard', tone: 'warning', icon: 'clock' },
  { value: 'ABSENT', label: 'Absent', tone: 'danger', icon: 'x' },
  { value: 'EXCUSED', label: 'Excusé', tone: 'info', icon: 'info' },
];
const CYCLE = ['PRESENT', 'LATE', 'ABSENT', 'EXCUSED'];

const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const shiftISO = (iso: string, days: number) => { const d = new Date(`${iso}T00:00:00`); d.setDate(d.getDate() + days); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const localeOf = (lng: string) => (lng === 'ar' ? 'ar' : lng === 'en' ? 'en-GB' : 'fr-FR');
const longDate = (iso: string, lng = 'fr') => new Date(`${iso}T00:00:00`).toLocaleDateString(localeOf(lng), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export default function AttendancePage() {
  const schoolId = useAuth((s) => s.activeSchoolId)!;
  const qc = useQueryClient();
  const can = useCan();
  const { t, i18n } = useTranslation();
  const canMark = can(P.ATTENDANCE_MARK);
  const [date, setDate] = useState(todayISO());
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const isToday = date === todayISO();

  const { data: sessions, isLoading: loadingSessions } = useQuery({
    queryKey: keys.schedule.sessions(schoolId, date),
    queryFn: () => get<Session[]>('/schedule/sessions', { date }),
  });

  // When the day changes, drop the previous day's selection so the first session of the new day is shown.
  useEffect(() => { setSessionId(null); }, [date]);
  useEffect(() => { if (sessions?.length && !sessionId) setSessionId(sessions[0].id); }, [sessions]);

  const { data: roster, isLoading: loadingRoster } = useQuery({
    queryKey: sessionId ? keys.attendance(schoolId, sessionId) : ['attendance', 'none'],
    queryFn: () => get<Roster>(`/attendance/sessions/${sessionId}`),
    enabled: !!sessionId,
  });

  useEffect(() => {
    if (roster) setMarks(Object.fromEntries(roster.roster.map((r) => [r.studentId, r.mark || 'PRESENT'])));
  }, [roster]);

  const setMark = (studentId: string, status: string) => setMarks((m) => ({ ...m, [studentId]: status }));
  const cycle = (studentId: string) => setMarks((m) => { const cur = m[studentId] || 'PRESENT'; return { ...m, [studentId]: CYCLE[(CYCLE.indexOf(cur) + 1) % CYCLE.length] }; });
  const allPresent = () => roster && setMarks(Object.fromEntries(roster.roster.map((r) => [r.studentId, 'PRESENT'])));

  const counts = roster ? roster.roster.reduce((acc, r) => { const m = marks[r.studentId] || 'PRESENT'; acc[m] = (acc[m] || 0) + 1; return acc; }, {} as Record<string, number>) : {};
  const presentTotal = (counts.PRESENT || 0) + (counts.LATE || 0);

  const save = async () => {
    if (!sessionId || !roster) return;
    setSaving(true);
    try {
      await put(`/attendance/sessions/${sessionId}`, { marks: roster.roster.map((r) => ({ studentId: r.studentId, status: marks[r.studentId] || 'PRESENT' })) });
      qc.invalidateQueries({ queryKey: ['attendance', schoolId] });
      qc.invalidateQueries({ queryKey: ['schedule', schoolId, 'sessions'] });
      qc.invalidateQueries({ queryKey: keys.dashboard(schoolId) });
      toast(t('attendance.saved'));
    } catch (e) { toast(apiErrorMessage(e), 'danger'); } finally { setSaving(false); }
  };

  return (
    <div>
      <div className="flex items-start justify-between gap-4 flex-wrap mb-5">
        <PageHeader title={t('pages.attendance.title')} subtitle={isToday ? t('pages.attendance.subtitle') : longDate(date, i18n.language)} />
        <div className="flex items-center gap-2">
          <Button variant="secondary" icon="chevron-left" onClick={() => setDate((d) => shiftISO(d, -1))}>{t('attendance.prevDay')}</Button>
          <input type="date" className="field focus-ring tnum" style={{ width: 'auto' }} value={date} onChange={(e) => setDate(e.target.value || todayISO())} />
          <Button variant="secondary" icon="chevron-right" onClick={() => setDate((d) => shiftISO(d, 1))}>{t('attendance.nextDay')}</Button>
          {!isToday && <Button variant="ghost" onClick={() => setDate(todayISO())}>{t('attendance.today')}</Button>}
        </div>
      </div>

      {loadingSessions ? <PageLoader /> : !sessions?.length ? (
        <Card><EmptyState icon="clipboard-check" title={isToday ? t('attendance.noSessionToday') : t('attendance.noSessionDay')} body={isToday ? t('attendance.noSessionBodyToday') : t('attendance.noSessionBodyDate', { date: longDate(date, i18n.language) })} /></Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* session rail */}
          <div className="lg:col-span-1 flex flex-col gap-2">
            {sessions.map((s) => (
              <button key={s.id} onClick={() => setSessionId(s.id)} data-active={s.id === sessionId ? '1' : '0'}
                className="card text-left flex items-center gap-3 transition-colors data-[active=1]:ring-2 data-[active=1]:ring-[var(--c-primary)]" style={{ padding: 12 }}>
                <span className="w-1 h-10 rounded-full flex-shrink-0" style={{ background: s.subjectColor }} />
                <div className="flex-1 min-w-0">
                  <p className="text-[13.5px] font-medium text-fg truncate">{s.subjectName} · {s.groupName}</p>
                  <p className="text-[12px] text-muted truncate">{s.from} · {s.roomCode}</p>
                </div>
                {s.attendanceMarked ? <Badge tone="success" dot>{t('attendance.done')}</Badge> : <Icon name="chevron-right" size={16} className="text-subtle" />}
              </button>
            ))}
          </div>

          {/* roster */}
          <div className="lg:col-span-2">
            {loadingRoster || !roster ? <PageLoader /> : (
              <Card pad={false} className="overflow-hidden">
                <div className="px-4 py-3.5 border-b border-border">
                  <div className="flex items-center justify-between gap-3">
                    <div><p className="text-[14.5px] font-semibold text-fg">{roster.session.subjectName} · {roster.session.groupName}</p><p className="text-[12.5px] text-muted">{roster.session.teacherName} · Salle {roster.session.roomCode}</p></div>
                    {canMark && <Button size="sm" variant="secondary" icon="check-square" onClick={allPresent}>{t('attendance.allPresent')}</Button>}
                  </div>
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[12.5px] mb-1.5"><span className="text-muted">{t('attendance.present')}</span><span className="font-semibold tnum">{presentTotal}/{roster.roster.length}</span></div>
                    <Progress value={presentTotal} max={roster.roster.length || 1} tone="success" />
                  </div>
                </div>

                <div className="divide-y divide-border">
                  {roster.roster.map((r) => {
                    const m = marks[r.studentId] || 'PRESENT';
                    const mk = MARKS.find((x) => x.value === m)!;
                    return (
                      <div key={r.studentId} className="flex items-center gap-3 px-4 py-2.5">
                        <Avatar name={`${r.firstName} ${r.lastName}`} color={r.color} size={34} />
                        <div className="flex-1 min-w-0" onClick={() => canMark && cycle(r.studentId)} role="button" tabIndex={0}>
                          <p className="text-[13.5px] font-medium text-fg truncate">{r.firstName} {r.lastName}</p>
                          <p className={`text-[11.5px] ${r.sessionsRemaining <= 1 ? 'text-danger' : 'text-subtle'}`}>{t('attendance.sessionsRemaining', { count: r.sessionsRemaining })}</p>
                        </div>
                        {/* desktop buttons */}
                        <div className="hidden sm:flex items-center gap-1">
                          {MARKS.map((opt) => (
                            <button key={opt.value} disabled={!canMark} onClick={() => setMark(r.studentId, opt.value)}
                              title={t(`attendance.marks.${opt.value}`)}
                              className={`inline-flex items-center justify-center w-8 h-8 rounded-[var(--r-md)] transition-colors ${m === opt.value ? `badge-${opt.tone}` : 'text-subtle hover:bg-surface2'}`}>
                              <Icon name={opt.icon} size={15} />
                            </button>
                          ))}
                        </div>
                        {/* mobile cycle badge */}
                        <button className="sm:hidden" disabled={!canMark} onClick={() => cycle(r.studentId)}><Badge tone={mk.tone} dot>{t(`attendance.marks.${mk.value}`)}</Badge></button>
                      </div>
                    );
                  })}
                </div>

                {canMark && (
                  <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-border bg-surface2">
                    <div className="flex items-center gap-3 text-[12px] text-muted">
                      <span className="text-success">{t('attendance.countPresent', { count: counts.PRESENT || 0 })}</span>
                      <span className="text-warning">{t('attendance.countLate', { count: counts.LATE || 0 })}</span>
                      <span className="text-danger">{t('attendance.countAbsent', { count: counts.ABSENT || 0 })}</span>
                    </div>
                    <Button variant="primary" icon="save" onClick={save} disabled={saving}>{saving ? t('attendance.saving') : t('attendance.save')}</Button>
                  </div>
                )}
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
