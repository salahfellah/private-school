import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import {
  Avatar, Badge, Button, Card, ConfirmDialog, EmptyState, FormField, Modal, PageHeader,
  SearchInput, Segmented, TableSkeleton, toast,
} from '../../components/ui';
import { Icon } from '../../components/Icon';
import { apiErrorMessage, del, get, patch, post } from '../../lib/api';
import { keys } from '../../lib/queryClient';
import { useAuth, useCan } from '../../stores/auth';
import { P } from '../../lib/permissions';

interface Teacher {
  id: string; title: string | null; firstName: string; lastName: string; specialty: string | null;
  ratePerSession: number; revenueSharePct: number; status: string; weeklyHours: number; phone: string | null; email: string | null;
  color: string; subjectCount: number; subjects: { id: string; name: string; code: string }[];
}

const STATUS: Record<string, { tone: string; label: string }> = {
  AVAILABLE: { tone: 'success', label: 'Disponible' },
  BUSY: { tone: 'warning', label: 'Occupé' },
  ON_LEAVE: { tone: 'neutral', label: 'En congé' },
};

export default function TeachersPage() {
  const schoolId = useAuth((s) => s.activeSchoolId)!;
  const qc = useQueryClient();
  const can = useCan();
  const { t: tr } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [modal, setModal] = useState<{ open: boolean; edit?: Teacher | null }>({ open: false });
  const [confirm, setConfirm] = useState<Teacher | null>(null);

  useEffect(() => { const t = setTimeout(() => setDebounced(search), 300); return () => clearTimeout(t); }, [search]);
  useEffect(() => {
    if (params.get('new') === '1') { setModal({ open: true }); params.delete('new'); setParams(params, { replace: true }); }
  }, [params]);

  const { data: teachers, isLoading } = useQuery({
    queryKey: keys.teachers(schoolId, debounced),
    queryFn: () => get<Teacher[]>('/teachers', debounced ? { search: debounced } : undefined),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['teachers', schoolId] });
  const doDelete = async () => {
    if (!confirm) return;
    try { await del(`/teachers/${confirm.id}`); invalidate(); toast(tr('teachers.deleted')); }
    catch (e) { toast(apiErrorMessage(e), 'danger'); }
  };

  return (
    <div>
      <PageHeader title={tr('pages.teachers.title')} subtitle={teachers ? tr('teachers.count', { count: teachers.length }) : undefined}
        actions={can(P.TEACHERS_CREATE) && <Button variant="primary" icon="plus" onClick={() => setModal({ open: true })}>{tr('teachers.newTeacher')}</Button>} />

      <div className="mb-4"><SearchInput value={search} onChange={setSearch} placeholder={tr('teachers.searchPlaceholder')} className="w-full sm:w-80" /></div>

      {isLoading ? <TableSkeleton rows={6} /> : !teachers?.length ? (
        <Card><EmptyState icon="graduation-cap" title={tr('teachers.empty')} /></Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {teachers.map((t) => (
            <Card key={t.id} className="card-hover">
              <div className="flex items-start gap-3">
                <Avatar name={`${t.firstName} ${t.lastName}`} color={t.color} size={44} />
                <div className="flex-1 min-w-0">
                  <p className="text-[14.5px] font-semibold text-fg truncate">{t.title} {t.firstName} {t.lastName}</p>
                  <p className="text-[12.5px] text-muted truncate">{t.specialty || '—'}</p>
                </div>
                <Badge tone={STATUS[t.status]?.tone || 'neutral'} dot>{tr(`teachers.statusOptions.${t.status}`, { defaultValue: t.status })}</Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-3.5 text-[12.5px]">
                <div><p className="text-subtle">{tr('teachers.revenueShare')}</p><p className="font-semibold text-fg tnum">{t.revenueSharePct}%</p></div>
                <div><p className="text-subtle">{tr('teachers.weeklyHours')}</p><p className="font-semibold text-fg tnum">{t.weeklyHours}h</p></div>
              </div>
              {t.subjects.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {t.subjects.map((s) => <Badge key={s.id} tone="neutral">{s.code}</Badge>)}
                </div>
              )}
              {(can(P.TEACHERS_UPDATE) || can(P.TEACHERS_DELETE)) && (
                <div className="flex items-center gap-2 mt-3.5 pt-3 border-t border-border">
                  {can(P.TEACHERS_UPDATE) && <Button size="sm" variant="secondary" icon="edit" onClick={() => setModal({ open: true, edit: t })}>{tr('common.edit')}</Button>}
                  {can(P.TEACHERS_DELETE) && <Button size="sm" variant="ghost" icon="trash" className="text-danger" onClick={() => setConfirm(t)} aria-label={tr('common.delete')} />}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <TeacherModal state={modal} onClose={() => setModal({ open: false })} onSaved={invalidate} />
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} onConfirm={doDelete}
        title={tr('teachers.deleteTitle')} confirmLabel={tr('common.delete')}
        body={confirm ? tr('teachers.deleteBody', { name: `${confirm.firstName} ${confirm.lastName}` }) : ''} />
    </div>
  );
}

const STATUS_VALUES = ['AVAILABLE', 'BUSY', 'ON_LEAVE'];
const COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

function TeacherModal({ state, onClose, onSaved }: { state: { open: boolean; edit?: Teacher | null }; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const edit = state.edit;
  const [form, setForm] = useState({ title: '', firstName: '', lastName: '', specialty: '', revenueSharePct: 0, status: 'AVAILABLE', phone: '', email: '', color: COLORS[0] });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (state.open) setForm({
      title: edit?.title || '', firstName: edit?.firstName || '', lastName: edit?.lastName || '',
      specialty: edit?.specialty || '', revenueSharePct: edit?.revenueSharePct || 0, status: edit?.status || 'AVAILABLE',
      phone: edit?.phone || '', email: edit?.email || '', color: edit?.color || COLORS[0],
    });
  }, [state.open]);

  const submit = async () => {
    if (!form.firstName.trim() || !form.lastName.trim()) { toast(t('teachers.nameRequired'), 'danger'); return; }
    setSaving(true);
    try {
      const payload = { ...form, title: form.title || undefined, specialty: form.specialty || undefined, phone: form.phone || undefined, email: form.email || undefined };
      if (edit) await patch(`/teachers/${edit.id}`, payload); else await post('/teachers', payload);
      onSaved(); toast(edit ? t('teachers.updated') : t('teachers.created')); onClose();
    } catch (e) { toast(apiErrorMessage(e), 'danger'); } finally { setSaving(false); }
  };

  return (
    <Modal open={state.open} onClose={onClose} icon="graduation-cap" title={edit ? t('teachers.editTeacher') : t('teachers.newTeacher')}
      footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" icon="check" onClick={submit} disabled={saving}>{t('common.save')}</Button></>}>
      <div className="grid grid-cols-3 gap-3.5">
        <FormField label={t('teachers.title_')}><input className="field focus-ring" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Dr." /></FormField>
        <FormField label={t('teachers.firstName')} required><input className="field focus-ring" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></FormField>
        <FormField label={t('teachers.lastName')} required><input className="field focus-ring" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></FormField>
      </div>
      <div className="grid grid-cols-2 gap-3.5">
        <FormField label={t('teachers.specialty')}><input className="field focus-ring" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} /></FormField>
        <FormField label={t('teachers.revenueSharePct')} hint={t('teachers.revenueShareHint')}>
          <input className="field focus-ring tnum" type="number" min={0} max={100} value={form.revenueSharePct || ''} onChange={(e) => setForm({ ...form, revenueSharePct: Math.max(0, Math.min(100, Number(e.target.value))) })} />
        </FormField>
        <FormField label={t('teachers.phone')}><input className="field focus-ring" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></FormField>
        <FormField label={t('teachers.email')}><input className="field focus-ring" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
      </div>
      <FormField label={t('teachers.status')}><Segmented value={form.status} onChange={(v) => setForm({ ...form, status: v })} options={STATUS_VALUES.map((v) => ({ value: v, label: t(`teachers.statusOptions.${v}`) }))} /></FormField>
      <FormField label={t('teachers.color')}>
        <div className="flex items-center gap-2">{COLORS.map((c) => <button key={c} type="button" onClick={() => setForm({ ...form, color: c })} className="w-7 h-7 rounded-full ring-line" style={{ background: c, outline: form.color === c ? '2px solid var(--c-fg)' : 'none', outlineOffset: 2 }} />)}</div>
      </FormField>
    </Modal>
  );
}
