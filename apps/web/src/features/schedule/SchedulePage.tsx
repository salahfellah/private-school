import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import {
  Button, Card, ConfirmDialog, Drawer, FormField, Modal, PageLoader, Segmented, Switch, toast,
} from '../../components/ui';
import { Icon } from '../../components/Icon';
import { apiErrorCode, apiErrorDetails, apiErrorMessage, del, get, post, patch } from '../../lib/api';
import { keys } from '../../lib/queryClient';
import { dayName, fmtHour, toMin } from '../../lib/utils';
import { useAuth, useCan } from '../../stores/auth';
import { P } from '../../lib/permissions';

interface Slot {
  id: string; dayOfWeek: number; startMin: number; endMin: number;
  groupId: string; groupName: string; subjectId: string; subjectName: string; subjectCode: string; subjectColor: string;
  teacherId: string; teacherName: string; roomId: string; roomCode: string;
  isSupplementary: boolean; date: string | null; hasConflict: boolean; conflictWith: string[];
}
interface Subject { id: string; name: string; color: string; groups: { id: string; name: string }[] }
interface Teacher { id: string; title: string | null; firstName: string; lastName: string }
interface Room { id: string; code: string }

// Full week (7/7). dayName() localises the header; order is Sunday → Saturday.
const DAYS = [{ i: 0 }, { i: 1 }, { i: 2 }, { i: 3 }, { i: 4 }, { i: 5 }, { i: 6 }];
// Default visible window 8h–18h, but expand automatically to fit any séance outside it (early morning / evening).
const DEFAULT_START_H = 8, DEFAULT_END_H = 18, HOUR = 56;

export default function SchedulePage() {
  const schoolId = useAuth((s) => s.activeSchoolId)!;
  const qc = useQueryClient();
  const can = useCan();
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [filterSubject, setFilterSubject] = useState('all');
  const [filterGroup, setFilterGroup] = useState('all');
  const [filterTeacher, setFilterTeacher] = useState('all');
  const [modal, setModal] = useState<{ open: boolean; edit?: Slot | null; day?: number; start?: number }>({ open: false });
  const [detail, setDetail] = useState<Slot | null>(null);
  const [confirm, setConfirm] = useState<Slot | null>(null);

  const filters = {
    ...(filterSubject !== 'all' ? { subjectId: filterSubject } : {}),
    ...(filterGroup !== 'all' ? { groupId: filterGroup } : {}),
    ...(filterTeacher !== 'all' ? { teacherId: filterTeacher } : {}),
  };
  const { data: slots, isLoading } = useQuery({ queryKey: keys.schedule.slots(schoolId, filters), queryFn: () => get<Slot[]>('/schedule/slots', filters) });
  const { data: subjects } = useQuery({ queryKey: keys.subjects(schoolId), queryFn: () => get<Subject[]>('/subjects') });
  const { data: teachers } = useQuery({ queryKey: keys.teachers(schoolId), queryFn: () => get<Teacher[]>('/teachers') });

  // Selecting a subject narrows the group list to that subject's groups; otherwise
  // all groups are offered, prefixed with their subject for clarity.
  const groupOptions = (subjects || [])
    .filter((s) => filterSubject === 'all' || s.id === filterSubject)
    .flatMap((s) => s.groups.map((g) => ({ id: g.id, label: filterSubject === 'all' ? `${s.name} · ${g.name}` : g.name })));

  // Changing the subject invalidates a group that no longer belongs to it.
  const onSubjectChange = (id: string) => {
    setFilterSubject(id);
    if (id !== 'all' && filterGroup !== 'all' && !(subjects?.find((s) => s.id === id)?.groups.some((g) => g.id === filterGroup))) {
      setFilterGroup('all');
    }
  };

  const activeSubject = subjects?.find((s) => s.id === filterSubject);
  const activeGroup = subjects?.flatMap((s) => s.groups).find((g) => g.id === filterGroup);
  const activeTeacher = teachers?.find((tt) => tt.id === filterTeacher);
  const filterLabel = [activeSubject?.name, activeGroup?.name, activeTeacher && `${activeTeacher.title || ''} ${activeTeacher.firstName} ${activeTeacher.lastName}`.trim()].filter(Boolean).join(' · ');

  useEffect(() => {
    if (params.get('new') === '1') { setModal({ open: true }); params.delete('new'); setParams(params, { replace: true }); }
  }, [params]);

  const conflictCount = useMemo(() => new Set((slots || []).filter((s) => s.hasConflict).map((s) => s.id)).size, [slots]);
  const { START_H, END_H } = useMemo(() => {
    const list = slots || [];
    if (!list.length) return { START_H: DEFAULT_START_H, END_H: DEFAULT_END_H };
    const minStart = Math.min(...list.map((s) => s.startMin));
    const maxEnd = Math.max(...list.map((s) => s.endMin));
    return {
      START_H: Math.max(0, Math.min(DEFAULT_START_H, Math.floor(minStart / 60))),
      END_H: Math.min(24, Math.max(DEFAULT_END_H, Math.ceil(maxEnd / 60))),
    };
  }, [slots]);
  const invalidate = () => qc.invalidateQueries({ queryKey: ['schedule', schoolId] });

  const doDelete = async () => {
    if (!confirm) return;
    try { await del(`/schedule/slots/${confirm.id}`); invalidate(); setDetail(null); toast(t('schedule.deleted')); }
    catch (e) { toast(apiErrorMessage(e), 'danger'); }
  };

  const hours = Array.from({ length: END_H - START_H }, (_, i) => START_H + i);

  return (
    <div>
      <PageHeaderRow subjects={subjects || []} filterSubject={filterSubject} setFilterSubject={onSubjectChange}
        groupOptions={groupOptions} filterGroup={filterGroup} setFilterGroup={setFilterGroup}
        teachers={teachers || []} filterTeacher={filterTeacher} setFilterTeacher={setFilterTeacher}
        canCreate={can(P.SCHEDULE_CREATE)} onNew={() => setModal({ open: true })} onPrint={() => window.print()} />

      {conflictCount > 0 && (
        <div className="flex items-center gap-2.5 px-4 py-2.5 mb-4 rounded-[var(--r-md)] badge-danger no-print">
          <Icon name="alert-triangle" size={16} />
          <span className="text-[13px] font-medium">{t('schedule.conflictsDetected', { count: conflictCount })}</span>
        </div>
      )}

      {isLoading ? <PageLoader /> : (
        <div className="schedule-print">
        <div className="print-only mb-3">
          <h2 className="text-[16px] font-semibold text-fg">{t('schedule.title')}{filterLabel ? ` — ${filterLabel}` : ''}</h2>
          <p className="text-[12px] text-muted">{t('schedule.weekType')}</p>
        </div>
        <Card pad={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[920px]">
              {/* header */}
              <div className="grid border-b border-border" style={{ gridTemplateColumns: `56px repeat(${DAYS.length}, 1fr)` }}>
                <div className="bg-surface2" />
                {DAYS.map((d) => <div key={d.i} className="px-3 py-2.5 text-center text-[12.5px] font-semibold text-fg bg-surface2 border-l border-border">{dayName(d.i)}</div>)}
              </div>
              {/* body */}
              <div className="grid relative" style={{ gridTemplateColumns: `56px repeat(${DAYS.length}, 1fr)`, height: (END_H - START_H) * HOUR }}>
                {/* hour gutter */}
                <div className="relative">
                  {hours.map((h, i) => <div key={h} className="absolute left-0 right-0 text-[11px] text-subtle text-right pr-2 tnum" style={{ top: i * HOUR - 6 }}>{String(h).padStart(2, '0')}:00</div>)}
                </div>
                {/* day columns */}
                {DAYS.map((d) => (
                  <div key={d.i} className="relative border-l border-border">
                    {hours.map((_, i) => <div key={i} className="absolute left-0 right-0 border-b border-border" style={{ top: i * HOUR, height: HOUR }} onClick={() => can(P.SCHEDULE_CREATE) && setModal({ open: true, day: d.i, start: (START_H + i) * 60 })} />)}
                    {(slots || []).filter((s) => s.dayOfWeek === d.i).map((s) => {
                      const top = ((s.startMin - START_H * 60) / 60) * HOUR;
                      const height = ((s.endMin - s.startMin) / 60) * HOUR;
                      return (
                        <button key={s.id} onClick={() => setDetail(s)}
                          className="absolute left-1 right-1 rounded-[var(--r-sm)] px-2 py-1 text-left overflow-hidden transition-transform hover:scale-[1.01] z-10"
                          style={{ top: top + 1, height: height - 2, background: `color-mix(in oklab, ${s.subjectColor} 16%, var(--c-surface))`, borderLeft: `3px solid ${s.subjectColor}`, boxShadow: s.hasConflict ? '0 0 0 1.5px var(--c-danger)' : 'none' }}>
                          <p className="text-[11.5px] font-semibold text-fg truncate leading-tight">{s.subjectCode} · {s.groupName}</p>
                          <p className="text-[10.5px] text-muted truncate">{fmtHour(s.startMin)} · {s.roomCode}{s.isSupplementary ? ` · ${t('schedule.supplementaryShort')}` : ''}</p>
                          {s.isSupplementary && <Icon name="plus-circle" size={12} className="text-primary absolute top-1 right-1" />}
                          {s.hasConflict && <Icon name="alert-triangle" size={12} className="text-danger absolute top-1 right-1" />}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
        </div>
      )}

      <SlotDetail slot={detail} onClose={() => setDetail(null)} canEdit={can(P.SCHEDULE_UPDATE)} canDelete={can(P.SCHEDULE_DELETE)}
        onEdit={() => { setModal({ open: true, edit: detail }); setDetail(null); }} onDelete={() => setConfirm(detail)} />
      <SlotModal state={modal} onClose={() => setModal({ open: false })} onSaved={invalidate} schoolId={schoolId} />
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} onConfirm={doDelete} title={t('schedule.deleteTitle')} confirmLabel={t('common.delete')}
        body={confirm ? t('schedule.deleteBody', { subject: confirm.subjectName, group: confirm.groupName, day: dayName(confirm.dayOfWeek) }) : ''} />
    </div>
  );
}

function PageHeaderRow({ subjects, filterSubject, setFilterSubject, groupOptions, filterGroup, setFilterGroup, teachers, filterTeacher, setFilterTeacher, canCreate, onNew, onPrint }: any) {
  const { t } = useTranslation();
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap mb-5 no-print">
      <div><h1 className="text-[20px] sm:text-[22px] font-semibold text-fg tracking-tight">{t('schedule.title')}</h1><p className="text-[13px] text-muted mt-1">{t('schedule.weekType')}</p></div>
      <div className="flex items-center gap-2 flex-wrap">
        <select className="field focus-ring" style={{ width: 'auto' }} value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}>
          <option value="all">{t('schedule.allSubjects')}</option>
          {subjects.map((s: Subject) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="field focus-ring" style={{ width: 'auto' }} value={filterGroup} onChange={(e) => setFilterGroup(e.target.value)}>
          <option value="all">{t('schedule.allGroups')}</option>
          {groupOptions.map((g: { id: string; label: string }) => <option key={g.id} value={g.id}>{g.label}</option>)}
        </select>
        <select className="field focus-ring" style={{ width: 'auto' }} value={filterTeacher} onChange={(e) => setFilterTeacher(e.target.value)}>
          <option value="all">{t('schedule.allTeachers')}</option>
          {teachers.map((tch: Teacher) => <option key={tch.id} value={tch.id}>{`${tch.title || ''} ${tch.firstName} ${tch.lastName}`.trim()}</option>)}
        </select>
        <Button variant="secondary" icon="printer" onClick={onPrint}>{t('common.print')}</Button>
        {canCreate && <Button variant="primary" icon="plus" onClick={onNew}>{t('schedule.newSession')}</Button>}
      </div>
    </div>
  );
}

function SlotDetail({ slot, onClose, canEdit, canDelete, onEdit, onDelete }: { slot: Slot | null; onClose: () => void; canEdit: boolean; canDelete: boolean; onEdit: () => void; onDelete: () => void }) {
  const { t } = useTranslation();
  return (
    <Drawer open={!!slot} onClose={onClose} title={slot ? `${slot.subjectName} · ${slot.groupName}` : ''} subtitle={slot ? `${dayName(slot.dayOfWeek)} ${fmtHour(slot.startMin)} – ${fmtHour(slot.endMin)}` : ''} width={380}
      footer={slot && <>{canDelete && <Button variant="danger" icon="trash" onClick={onDelete}>{t('common.delete')}</Button>}{canEdit && <Button variant="primary" icon="edit" onClick={onEdit}>{t('common.edit')}</Button>}</>}>
      {slot && (
        <div className="space-y-3">
          {slot.hasConflict && <div className="flex items-center gap-2 px-3 py-2 rounded-[var(--r-md)] badge-danger text-[12.5px]"><Icon name="alert-triangle" size={14} /> {t('schedule.conflictWith', { count: slot.conflictWith.length })}</div>}
          {slot.isSupplementary && <div className="flex items-center gap-2 px-3 py-2 rounded-[var(--r-md)] badge-info text-[12.5px]"><Icon name="plus-circle" size={14} /> {t('schedule.supplementary')}</div>}
          <Row icon="book-open" label={t('schedule.subject')} value={`${slot.subjectName} (${slot.subjectCode})`} />
          <Row icon="users" label={t('schedule.group')} value={slot.groupName} />
          <Row icon="graduation-cap" label={t('schedule.teacher')} value={slot.teacherName} />
          <Row icon="door-open" label={t('schedule.room')} value={slot.roomCode} />
          <Row icon="clock" label={t('schedule.time')} value={`${fmtHour(slot.startMin)} – ${fmtHour(slot.endMin)}`} />
        </div>
      )}
    </Drawer>
  );
}
function Row({ icon, label, value }: { icon: string; label: string; value: string }) {
  return <div className="flex items-center gap-3 py-2 border-b border-border last:border-0"><Icon name={icon} size={16} className="text-subtle" /><span className="text-[13px] text-muted flex-1">{label}</span><span className="text-[13px] font-medium text-fg">{value}</span></div>;
}

function SlotModal({ state, onClose, onSaved, schoolId }: { state: { open: boolean; edit?: Slot | null; day?: number; start?: number }; onClose: () => void; onSaved: () => void; schoolId: string }) {
  const { t } = useTranslation();
  const edit = state.edit;
  const [groupId, setGroupId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState(0);
  const [start, setStart] = useState('08:00');
  const [end, setEnd] = useState('10:00');
  const [isSupplementary, setIsSupplementary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [conflicts, setConflicts] = useState<Slot[]>([]);

  const { data: subjects } = useQuery({ queryKey: keys.subjects(schoolId), queryFn: () => get<Subject[]>('/subjects'), enabled: state.open });
  const { data: teachers } = useQuery({ queryKey: keys.teachers(schoolId), queryFn: () => get<Teacher[]>('/teachers'), enabled: state.open });
  const { data: rooms } = useQuery({ queryKey: keys.rooms(schoolId), queryFn: () => get<Room[]>('/rooms'), enabled: state.open });

  useEffect(() => {
    if (!state.open) return;
    setConflicts([]);
    if (edit) {
      setGroupId(edit.groupId); setTeacherId(edit.teacherId); setRoomId(edit.roomId);
      setDayOfWeek(edit.dayOfWeek); setStart(fmtHour(edit.startMin)); setEnd(fmtHour(edit.endMin));
      setIsSupplementary(!!edit.isSupplementary);
    } else {
      setGroupId(''); setTeacherId(''); setRoomId('');
      setDayOfWeek(state.day ?? 0); setStart(fmtHour(state.start ?? 480)); setEnd(fmtHour((state.start ?? 480) + 120));
      setIsSupplementary(false);
    }
  }, [state.open]);

  const allGroups = (subjects || []).flatMap((s) => s.groups.map((g) => ({ id: g.id, label: `${s.name} · ${g.name}` })));

  const submit = async () => {
    if (!groupId || !teacherId || !roomId) { toast(t('schedule.groupTeacherRoomRequired'), 'danger'); return; }
    setSaving(true);
    try {
      const payload = { groupId, teacherId, roomId, dayOfWeek, startMin: toMin(start), endMin: toMin(end), isSupplementary };
      if (edit) await patch(`/schedule/slots/${edit.id}`, payload); else await post('/schedule/slots', payload);
      onSaved();
      toast(t('schedule.saved'));
      onClose();
    } catch (e) {
      // The API rejects overlapping séances; surface the conflicting ones instead of saving.
      if (apiErrorCode(e) === 'SCHEDULE_CONFLICT') {
        setConflicts(apiErrorDetails<Slot[]>(e) || []);
        toast(t('schedule.conflictBlocked'), 'danger');
      } else {
        toast(apiErrorMessage(e), 'danger');
      }
    } finally { setSaving(false); }
  };

  return (
    <Modal open={state.open} onClose={onClose} icon="calendar-plus" title={edit ? t('schedule.editSession') : t('schedule.newSession')}
      footer={<><Button variant="ghost" onClick={onClose}>{t('common.close')}</Button><Button variant="primary" icon="check" onClick={submit} disabled={saving}>{t('common.save')}</Button></>}>
      {conflicts.length > 0 && (
        <div className="px-3 py-2 rounded-[var(--r-md)] badge-danger text-[12.5px]">
          <p className="font-semibold flex items-center gap-1.5"><Icon name="alert-triangle" size={14} /> {t('schedule.conflictDetected')}</p>
          {conflicts.map((c) => <p key={c.id} className="mt-0.5">{c.subjectCode} · {c.roomCode} · {fmtHour(c.startMin)}</p>)}
        </div>
      )}
      <FormField label={t('schedule.group')} required>
        <select className="field focus-ring" value={groupId} onChange={(e) => setGroupId(e.target.value)}><option value="">{t('schedule.selectGroup')}</option>{allGroups.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}</select>
      </FormField>
      <div className="grid grid-cols-2 gap-3.5">
        <FormField label={t('schedule.teacher')} required><select className="field focus-ring" value={teacherId} onChange={(e) => setTeacherId(e.target.value)}><option value="">{t('schedule.selectGroup')}</option>{(teachers || []).map((tch) => <option key={tch.id} value={tch.id}>{tch.title} {tch.firstName} {tch.lastName}</option>)}</select></FormField>
        <FormField label={t('schedule.room')} required><select className="field focus-ring" value={roomId} onChange={(e) => setRoomId(e.target.value)}><option value="">{t('schedule.selectGroup')}</option>{(rooms || []).map((r) => <option key={r.id} value={r.id}>{r.code}</option>)}</select></FormField>
      </div>
      <FormField label={t('schedule.day')}><Segmented value={String(dayOfWeek)} onChange={(v) => setDayOfWeek(Number(v))} options={DAYS.map((d) => ({ value: String(d.i), label: dayName(d.i).slice(0, 3) }))} /></FormField>
      <div className="grid grid-cols-2 gap-3.5">
        <FormField label={t('schedule.start')}><input className="field focus-ring" type="time" value={start} onChange={(e) => setStart(e.target.value)} /></FormField>
        <FormField label={t('schedule.end')}><input className="field focus-ring" type="time" value={end} onChange={(e) => setEnd(e.target.value)} /></FormField>
      </div>
      <div className="flex items-center justify-between gap-3 mt-1 py-1">
        <div><p className="text-[13px] font-medium text-fg">{t('schedule.supplementary')}</p><p className="text-[12px] text-muted">{t('schedule.supplementaryHint')}</p></div>
        <Switch checked={isSupplementary} onChange={setIsSupplementary} />
      </div>
    </Modal>
  );
}
