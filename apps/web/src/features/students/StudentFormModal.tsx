import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, FormField, Modal, toast } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { apiErrorMessage, get, patch, post } from '../../lib/api';
import { keys } from '../../lib/queryClient';
import { money } from '../../lib/utils';
import { useAuth } from '../../stores/auth';

interface Group { id: string; name: string; monthlyFee: number }
interface Subject { id: string; name: string; code: string; color: string; groups: Group[] }
export interface StudentForForm {
  id: string; firstName: string; lastName: string; level: string;
  email?: string | null; phone?: string | null; parentPhone?: string | null;
  enrollments?: { groupId: string; status: string }[];
}

const LEVELS = ['1AS', '2AS', '3AS', '4AM', 'Autre'];

export function StudentFormModal({ open, onClose, student }: { open: boolean; onClose: () => void; student?: StudentForForm | null }) {
  const schoolId = useAuth((s) => s.activeSchoolId)!;
  const qc = useQueryClient();
  const { t } = useTranslation();
  const editing = !!student;
  const [form, setForm] = useState({ firstName: '', lastName: '', level: '1AS', email: '', phone: '', parentPhone: '' });
  const [groupIds, setGroupIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const { data: subjects } = useQuery({
    queryKey: keys.subjects(schoolId),
    queryFn: () => get<Subject[]>('/subjects'),
    enabled: open,
  });

  useEffect(() => {
    if (!open) return;
    setForm({
      firstName: student?.firstName || '', lastName: student?.lastName || '', level: student?.level || '1AS',
      email: student?.email || '', phone: student?.phone || '', parentPhone: student?.parentPhone || '',
    });
    setGroupIds((student?.enrollments || []).filter((e) => e.status === 'ACTIVE').map((e) => e.groupId));
  }, [open, student]);

  const allGroups = (subjects || []).flatMap((s) => s.groups.map((g) => ({ ...g, subject: s })));
  const total = allGroups.filter((g) => groupIds.includes(g.id)).reduce((sum, g) => sum + g.monthlyFee, 0);
  const toggle = (id: string) => setGroupIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const submit = async () => {
    if (!form.firstName.trim() || !form.lastName.trim()) { toast(t('students.form.nameRequired'), 'danger'); return; }
    setSaving(true);
    try {
      const payload = {
        firstName: form.firstName.trim(), lastName: form.lastName.trim(), level: form.level,
        email: form.email || undefined, phone: form.phone || undefined, parentPhone: form.parentPhone || undefined,
        groupIds,
      };
      if (editing) await patch(`/students/${student!.id}`, payload);
      else await post('/students', payload);
      qc.invalidateQueries({ queryKey: ['students', schoolId] });
      qc.invalidateQueries({ queryKey: keys.dashboard(schoolId) });
      toast(editing ? t('students.form.updated') : t('students.form.created'));
      onClose();
    } catch (e) {
      toast(apiErrorMessage(e), 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="lg" icon={editing ? 'edit' : 'user-plus'}
      title={editing ? t('students.form.editTitle') : t('students.form.createTitle')}
      subtitle={editing ? `${student?.firstName} ${student?.lastName}` : t('students.form.createSub')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="primary" icon="check" onClick={submit} disabled={saving}>{saving ? t('common.saving') : editing ? t('common.save') : t('students.form.enroll')}</Button>
      </>}>
      <div className="grid grid-cols-2 gap-3.5">
        <FormField label={t('students.form.firstName')} required><input className="field focus-ring" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></FormField>
        <FormField label={t('students.form.lastName')} required><input className="field focus-ring" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></FormField>
        <FormField label={t('students.form.level')}>
          <select className="field focus-ring" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
            {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </FormField>
        <FormField label={t('students.form.email')}><input className="field focus-ring" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
        <FormField label={t('students.form.phone')}><input className="field focus-ring" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></FormField>
        <FormField label={t('students.form.parentPhone')}><input className="field focus-ring" value={form.parentPhone} onChange={(e) => setForm({ ...form, parentPhone: e.target.value })} /></FormField>
      </div>

      <FormField label={t('students.form.groups')} hint={t('students.form.groupsHint')}>
        <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto -mx-1 px-1">
          {(subjects || []).map((s) => (
            <div key={s.id}>
              <p className="text-[11.5px] font-semibold text-muted mb-1 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ background: s.color }} /> {s.name}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {s.groups.length === 0 && <span className="text-[12px] text-subtle">{t('students.form.noGroup')}</span>}
                {s.groups.map((g) => {
                  const on = groupIds.includes(g.id);
                  return (
                    <button key={g.id} type="button" onClick={() => toggle(g.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--r-md)] text-[12.5px] border transition-colors ${on ? 'bg-primary-weak text-on-tint border-primary' : 'border-border text-fg hover:bg-surface2'}`}>
                      {on && <Icon name="check" size={13} />}
                      {g.name} · {money(g.monthlyFee)}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </FormField>

      <div className="flex items-center justify-between px-3.5 py-2.5 rounded-[var(--r-md)] bg-surface2">
        <span className="text-[13px] text-muted">{t('students.form.monthlyTotal')}</span>
        <span className="text-[16px] font-semibold tnum text-fg">{money(total)}</span>
      </div>
    </Modal>
  );
}
