import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import {
  Avatar, Badge, Button, Card, ConfirmDialog, EmptyState, FormField, Modal, PageHeader, toast, TableSkeleton,
} from '../../components/ui';
import { Icon } from '../../components/Icon';
import { apiErrorMessage, del, get, patch, post } from '../../lib/api';
import { keys } from '../../lib/queryClient';
import { money } from '../../lib/utils';
import { useAuth, useCan } from '../../stores/auth';
import { P } from '../../lib/permissions';

interface Group { id: string; name: string; sessionsPerWeek: number; capacity: number | null; monthlyFee: number; roomCode: string | null; studentCount: number; students: { id: string; name: string; color: string }[] }
interface Subject { id: string; name: string; code: string; color: string; monthlyFee: number; levelLabel: string | null; headTeacherName: string | null; studentCount: number; groups: Group[] }

const COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6'];

export default function SubjectsPage() {
  const schoolId = useAuth((s) => s.activeSchoolId)!;
  const qc = useQueryClient();
  const can = useCan();
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [subjectModal, setSubjectModal] = useState<{ open: boolean; edit?: Subject | null }>({ open: false });
  const [groupModal, setGroupModal] = useState<{ open: boolean; subjectId?: string; edit?: Group | null }>({ open: false });
  const [confirm, setConfirm] = useState<{ kind: 'subject' | 'group'; id: string; name: string } | null>(null);

  const { data: subjects, isLoading } = useQuery({ queryKey: keys.subjects(schoolId), queryFn: () => get<Subject[]>('/subjects') });

  useEffect(() => {
    if (params.get('new') === '1') { setSubjectModal({ open: true }); params.delete('new'); setParams(params, { replace: true }); }
  }, [params]);

  const invalidate = () => qc.invalidateQueries({ queryKey: keys.subjects(schoolId) });
  const doDelete = async () => {
    if (!confirm) return;
    try {
      await del(confirm.kind === 'subject' ? `/subjects/${confirm.id}` : `/groups/${confirm.id}`);
      invalidate(); toast(t('subjects.deleted'));
    } catch (e) { toast(apiErrorMessage(e), 'danger'); }
  };

  return (
    <div>
      <PageHeader title={t('pages.subjects.title')} subtitle={subjects ? t('subjects.count', { count: subjects.length }) : undefined}
        actions={can(P.SUBJECTS_CREATE) && <Button variant="primary" icon="plus" onClick={() => setSubjectModal({ open: true })}>{t('subjects.newSubject')}</Button>} />

      {isLoading ? <TableSkeleton rows={5} /> : !subjects?.length ? (
        <Card><EmptyState icon="book-open" title={t('subjects.empty')} body={t('subjects.emptyBody')} /></Card>
      ) : (
        <div className="flex flex-col gap-3">
          {subjects.map((s) => {
            const open = expanded === s.id;
            return (
              <Card key={s.id} pad={false} className="overflow-hidden">
                <button onClick={() => setExpanded(open ? null : s.id)} className="w-full flex items-center gap-3.5 px-4 py-3.5 hover:bg-surface2 transition-colors text-left">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-[var(--r-md)] flex-shrink-0" style={{ background: `color-mix(in oklab, ${s.color} 16%, var(--c-surface))`, color: s.color }}><Icon name="book-open" size={19} /></span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2"><p className="text-[14.5px] font-semibold text-fg">{s.name}</p><Badge tone="neutral">{s.code}</Badge></div>
                    <p className="text-[12.5px] text-muted">{t('subjects.groupsStudentsFee', { groups: s.groups.length, students: s.studentCount, fee: money(s.monthlyFee) })}{s.headTeacherName ? ` · ${s.headTeacherName}` : ''}</p>
                  </div>
                  {can(P.SUBJECTS_UPDATE) && <span role="button" tabIndex={0} className="btn btn-ghost btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); setSubjectModal({ open: true, edit: s }); }}><Icon name="edit" size={15} /></span>}
                  {can(P.SUBJECTS_DELETE) && <span role="button" tabIndex={0} className="btn btn-ghost btn-icon btn-sm text-danger" onClick={(e) => { e.stopPropagation(); setConfirm({ kind: 'subject', id: s.id, name: s.name }); }}><Icon name="trash" size={15} /></span>}
                  <Icon name={open ? 'chevron-up' : 'chevron-down'} size={18} className="text-subtle" />
                </button>
                {open && (
                  <div className="px-4 pb-4 pt-1 border-t border-border bg-surface2">
                    <div className="flex items-center justify-between py-2.5">
                      <p className="text-[12px] font-semibold uppercase tracking-wide text-subtle">{t('subjects.groups')}</p>
                      {can(P.GROUPS_CREATE) && <Button size="sm" variant="secondary" icon="plus" onClick={() => setGroupModal({ open: true, subjectId: s.id })}>{t('subjects.addGroup')}</Button>}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {s.groups.length === 0 && <p className="text-[13px] text-muted py-2">{t('subjects.noGroups')}</p>}
                      {s.groups.map((g) => (
                        <div key={g.id} className="card flex items-center gap-3" style={{ padding: 12 }}>
                          <div className="flex-1 min-w-0">
                            <p className="text-[13.5px] font-medium text-fg">{g.name}</p>
                            <p className="text-[12px] text-muted">{t('subjects.groupInfo', { students: g.studentCount, perWeek: g.sessionsPerWeek, fee: money(g.monthlyFee) })}{g.roomCode ? ` · ${g.roomCode}` : ''}</p>
                            <div className="flex -space-x-1.5 mt-1.5">
                              {g.students.map((st) => <Avatar key={st.id} name={st.name} color={st.color} size={22} />)}
                              {g.studentCount > g.students.length && <span className="inline-flex items-center justify-center w-[22px] h-[22px] rounded-full bg-surface3 text-[10px] text-muted ring-line">+{g.studentCount - g.students.length}</span>}
                            </div>
                          </div>
                          {can(P.GROUPS_UPDATE) && <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setGroupModal({ open: true, subjectId: s.id, edit: g })}><Icon name="edit" size={14} /></button>}
                          {can(P.GROUPS_DELETE) && <button className="btn btn-ghost btn-icon btn-sm text-danger" onClick={() => setConfirm({ kind: 'group', id: g.id, name: g.name })}><Icon name="trash" size={14} /></button>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <SubjectModal state={subjectModal} onClose={() => setSubjectModal({ open: false })} onSaved={invalidate} schoolId={schoolId} colors={COLORS} />
      <GroupModal state={groupModal} onClose={() => setGroupModal({ open: false })} onSaved={invalidate} />
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} onConfirm={doDelete}
        title={confirm?.kind === 'subject' ? t('subjects.deleteSubjectTitle') : t('subjects.deleteGroupTitle')} confirmLabel={t('common.delete')}
        body={confirm ? t('subjects.deleteBody', { name: confirm.name }) : ''} />
    </div>
  );
}

function SubjectModal({ state, onClose, onSaved, colors }: { state: { open: boolean; edit?: Subject | null }; onClose: () => void; onSaved: () => void; schoolId: string; colors: string[] }) {
  const { t } = useTranslation();
  const edit = state.edit;
  const [form, setForm] = useState({ name: '', code: '', monthlyFee: 0, color: colors[0], levelLabel: '' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (state.open) setForm({ name: edit?.name || '', code: edit?.code || '', monthlyFee: edit?.monthlyFee || 0, color: edit?.color || colors[0], levelLabel: edit?.levelLabel || '' });
  }, [state.open]);

  const submit = async () => {
    if (!form.name.trim() || !form.code.trim()) { toast(t('subjects.nameCodeRequired'), 'danger'); return; }
    setSaving(true);
    try {
      const payload = { name: form.name.trim(), code: form.code.trim(), monthlyFee: form.monthlyFee, color: form.color, levelLabel: form.levelLabel || undefined };
      if (edit) await patch(`/subjects/${edit.id}`, payload); else await post('/subjects', payload);
      onSaved(); toast(edit ? t('subjects.subjectUpdated') : t('subjects.subjectCreated')); onClose();
    } catch (e) { toast(apiErrorMessage(e), 'danger'); } finally { setSaving(false); }
  };

  return (
    <Modal open={state.open} onClose={onClose} icon="book-open" title={edit ? t('subjects.editSubject') : t('subjects.newSubject')}
      footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" icon="check" onClick={submit} disabled={saving}>{t('common.save')}</Button></>}>
      <div className="grid grid-cols-2 gap-3.5">
        <FormField label={t('subjects.name')} required className="col-span-2"><input className="field focus-ring" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></FormField>
        <FormField label={t('subjects.code')} required><input className="field focus-ring uppercase" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></FormField>
        <FormField label={t('subjects.monthlyFee')}><input className="field focus-ring tnum" type="number" value={form.monthlyFee || ''} onChange={(e) => setForm({ ...form, monthlyFee: Number(e.target.value) })} /></FormField>
      </div>
      <FormField label={t('subjects.color')}>
        <div className="flex items-center gap-2">
          {colors.map((c) => <button key={c} type="button" onClick={() => setForm({ ...form, color: c })} className="w-7 h-7 rounded-full ring-line" style={{ background: c, outline: form.color === c ? '2px solid var(--c-fg)' : 'none', outlineOffset: 2 }} />)}
        </div>
      </FormField>
    </Modal>
  );
}

function GroupModal({ state, onClose, onSaved }: { state: { open: boolean; subjectId?: string; edit?: Group | null }; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const edit = state.edit;
  const [form, setForm] = useState({ name: '', sessionsPerWeek: 2, capacity: 20, monthlyFee: 0 });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (state.open) setForm({ name: edit?.name || '', sessionsPerWeek: edit?.sessionsPerWeek || 2, capacity: edit?.capacity || 20, monthlyFee: edit?.monthlyFee || 0 });
  }, [state.open]);

  const submit = async () => {
    if (!form.name.trim()) { toast(t('subjects.nameRequired'), 'danger'); return; }
    setSaving(true);
    try {
      const payload = { name: form.name.trim(), sessionsPerWeek: form.sessionsPerWeek, capacity: form.capacity, monthlyFee: form.monthlyFee || undefined };
      if (edit) await patch(`/groups/${edit.id}`, payload); else await post(`/subjects/${state.subjectId}/groups`, payload);
      onSaved(); toast(edit ? t('subjects.groupUpdated') : t('subjects.groupCreated')); onClose();
    } catch (e) { toast(apiErrorMessage(e), 'danger'); } finally { setSaving(false); }
  };

  return (
    <Modal open={state.open} onClose={onClose} icon="users" title={edit ? t('subjects.editGroup') : t('subjects.newGroup')} size="sm"
      footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" icon="check" onClick={submit} disabled={saving}>{t('common.save')}</Button></>}>
      <FormField label={t('subjects.groupName')} required><input className="field focus-ring" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t('subjects.groupPlaceholder')} /></FormField>
      <div className="grid grid-cols-3 gap-3">
        <FormField label={t('subjects.sessionsPerWeek')}><input className="field focus-ring tnum" type="number" min={1} max={7} value={form.sessionsPerWeek} onChange={(e) => setForm({ ...form, sessionsPerWeek: Number(e.target.value) })} /></FormField>
        <FormField label={t('subjects.capacity')}><input className="field focus-ring tnum" type="number" min={1} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} /></FormField>
        <FormField label={t('subjects.fee')}><input className="field focus-ring tnum" type="number" value={form.monthlyFee || ''} onChange={(e) => setForm({ ...form, monthlyFee: Number(e.target.value) })} placeholder={t('subjects.feeInherited')} /></FormField>
      </div>
    </Modal>
  );
}
