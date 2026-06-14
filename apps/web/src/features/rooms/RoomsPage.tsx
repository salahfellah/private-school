import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import {
  Badge, Button, Card, ConfirmDialog, EmptyState, FormField, KpiCard, Modal, PageHeader,
  Segmented, TableSkeleton, toast,
} from '../../components/ui';
import { Icon } from '../../components/Icon';
import { apiErrorMessage, del, get, patch, post } from '../../lib/api';
import { keys } from '../../lib/queryClient';
import { useAuth, useCan } from '../../stores/auth';
import { P } from '../../lib/permissions';

interface Room { id: string; code: string; capacity: number; type: string; status: string; equipment: string[] }

const TYPE_ICON: Record<string, string> = { CLASSROOM: 'door-open', LAB: 'flask', COMPUTER_LAB: 'monitor', GYM: 'dumbbell', OTHER: 'building' };
const STATUS_TONE: Record<string, string> = { AVAILABLE: 'success', OCCUPIED: 'warning', MAINTENANCE: 'danger' };

export default function RoomsPage() {
  const schoolId = useAuth((s) => s.activeSchoolId)!;
  const qc = useQueryClient();
  const can = useCan();
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [modal, setModal] = useState<{ open: boolean; edit?: Room | null }>({ open: false });
  const [confirm, setConfirm] = useState<Room | null>(null);

  useEffect(() => {
    if (params.get('new') === '1') { setModal({ open: true }); params.delete('new'); setParams(params, { replace: true }); }
  }, [params]);

  const { data: rooms, isLoading } = useQuery({ queryKey: keys.rooms(schoolId), queryFn: () => get<Room[]>('/rooms') });

  const counts = {
    total: rooms?.length || 0,
    available: rooms?.filter((r) => r.status === 'AVAILABLE').length || 0,
    occupied: rooms?.filter((r) => r.status === 'OCCUPIED').length || 0,
    capacity: rooms?.reduce((s, r) => s + r.capacity, 0) || 0,
  };

  const invalidate = () => qc.invalidateQueries({ queryKey: keys.rooms(schoolId) });
  const doDelete = async () => {
    if (!confirm) return;
    try { await del(`/rooms/${confirm.id}`); invalidate(); toast(t('rooms.deleted')); }
    catch (e) { toast(apiErrorMessage(e), 'danger'); }
  };

  return (
    <div>
      <PageHeader title={t('pages.rooms.title')} subtitle={t('rooms.count', { count: counts.total })}
        actions={can(P.ROOMS_CREATE) && <Button variant="primary" icon="plus" onClick={() => setModal({ open: true })}>{t('rooms.newRoom')}</Button>} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
        <KpiCard label={t('rooms.total')} value={counts.total} icon="door-open" />
        <KpiCard label={t('rooms.available')} value={counts.available} icon="check-circle" />
        <KpiCard label={t('rooms.occupied')} value={counts.occupied} icon="clock" />
        <KpiCard label={t('rooms.totalCapacity')} value={counts.capacity} icon="users" />
      </div>

      {isLoading ? <TableSkeleton rows={6} /> : !rooms?.length ? (
        <Card><EmptyState icon="door-open" title={t('rooms.empty')} /></Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {rooms.map((r) => (
            <Card key={r.id} className="card-hover">
              <div className="flex items-start gap-3">
                <span className="inline-flex items-center justify-center w-11 h-11 rounded-[var(--r-md)] bg-primary-weak text-on-tint flex-shrink-0"><Icon name={TYPE_ICON[r.type] || 'door-open'} size={20} /></span>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-semibold text-fg">{r.code}</p>
                  <p className="text-[12.5px] text-muted">{t(`rooms.typeLabels.${r.type}`, { defaultValue: r.type })} · {t('rooms.places', { count: r.capacity })}</p>
                </div>
                <Badge tone={STATUS_TONE[r.status] || 'neutral'} dot>{t(`rooms.statusLabels.${r.status}`, { defaultValue: r.status })}</Badge>
              </div>
              {r.equipment.length > 0 && <div className="flex flex-wrap gap-1.5 mt-3">{r.equipment.map((e, i) => <Badge key={i} tone="neutral">{e}</Badge>)}</div>}
              {(can(P.ROOMS_UPDATE) || can(P.ROOMS_DELETE)) && (
                <div className="flex items-center gap-2 mt-3.5 pt-3 border-t border-border">
                  {can(P.ROOMS_UPDATE) && <Button size="sm" variant="secondary" icon="edit" onClick={() => setModal({ open: true, edit: r })}>{t('common.edit')}</Button>}
                  {can(P.ROOMS_DELETE) && <Button size="sm" variant="ghost" icon="trash" className="text-danger" onClick={() => setConfirm(r)} aria-label={t('common.delete')} />}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <RoomModal state={modal} onClose={() => setModal({ open: false })} onSaved={invalidate} />
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} onConfirm={doDelete}
        title={t('rooms.deleteTitle')} confirmLabel={t('common.delete')}
        body={confirm ? t('rooms.deleteBody', { code: confirm.code }) : ''} />
    </div>
  );
}

const TYPE_OPTION_VALUES = ['CLASSROOM', 'LAB', 'COMPUTER_LAB', 'GYM'];
const STATUS_OPTION_VALUES = ['AVAILABLE', 'OCCUPIED', 'MAINTENANCE'];

function RoomModal({ state, onClose, onSaved }: { state: { open: boolean; edit?: Room | null }; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const edit = state.edit;
  const [form, setForm] = useState({ code: '', capacity: 30, type: 'CLASSROOM', status: 'AVAILABLE', equipment: '' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (state.open) setForm({ code: edit?.code || '', capacity: edit?.capacity || 30, type: edit?.type || 'CLASSROOM', status: edit?.status || 'AVAILABLE', equipment: (edit?.equipment || []).join(', ') });
  }, [state.open]);

  const submit = async () => {
    if (!form.code.trim()) { toast(t('rooms.codeRequired'), 'danger'); return; }
    setSaving(true);
    try {
      const payload = { code: form.code.trim(), capacity: form.capacity, type: form.type, status: form.status, equipment: form.equipment.split(',').map((e) => e.trim()).filter(Boolean) };
      if (edit) await patch(`/rooms/${edit.id}`, payload); else await post('/rooms', payload);
      onSaved(); toast(edit ? t('rooms.updated') : t('rooms.created')); onClose();
    } catch (e) { toast(apiErrorMessage(e), 'danger'); } finally { setSaving(false); }
  };

  const typeOptions = TYPE_OPTION_VALUES.map((v) => ({ value: v, label: t(`rooms.typeOptions.${v}`) }));
  const statusOptions = STATUS_OPTION_VALUES.map((v) => ({ value: v, label: t(`rooms.statusLabels.${v}`) }));

  return (
    <Modal open={state.open} onClose={onClose} icon="door-open" title={edit ? t('rooms.editRoom') : t('rooms.newRoom')} size="sm"
      footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" icon="check" onClick={submit} disabled={saving}>{t('common.save')}</Button></>}>
      <div className="grid grid-cols-2 gap-3.5">
        <FormField label={t('rooms.code')} required><input className="field focus-ring" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="A-101" /></FormField>
        <FormField label={t('rooms.capacity')}><input className="field focus-ring tnum" type="number" min={1} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} /></FormField>
      </div>
      <FormField label={t('rooms.type')}><Segmented value={form.type} onChange={(v) => setForm({ ...form, type: v })} options={typeOptions} /></FormField>
      <FormField label={t('rooms.status')}><Segmented value={form.status} onChange={(v) => setForm({ ...form, status: v })} options={statusOptions} /></FormField>
      <FormField label={t('rooms.equipment')} hint={t('rooms.equipmentHint')}><input className="field focus-ring" value={form.equipment} onChange={(e) => setForm({ ...form, equipment: e.target.value })} placeholder={t('rooms.equipmentPlaceholder')} /></FormField>
    </Modal>
  );
}
