import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  Button, Card, FormField, Modal, PageHeader, SectionTitle, Segmented, Switch, toast,
} from '../../components/ui';
import { Icon } from '../../components/Icon';
import { apiErrorMessage, del, get, patch, post, put } from '../../lib/api';
import { fmtDate } from '../../lib/utils';
import { useAuth, useCan } from '../../stores/auth';
import { usePrefs } from '../../stores/prefs';
import { P } from '../../lib/permissions';

const SECTIONS = [
  { id: 'general', icon: 'building', perm: P.SETTINGS_READ },
  { id: 'appearance', icon: 'sun', perm: null },
  { id: 'notifications', icon: 'bell', perm: P.NOTIFICATIONS_READ },
  { id: 'account', icon: 'user', perm: null },
  { id: 'security', icon: 'shield', perm: null },
];

export default function SettingsPage() {
  const can = useCan();
  const { t } = useTranslation();
  const [section, setSection] = useState('general');
  const sections = SECTIONS.filter((s) => !s.perm || can(s.perm));

  return (
    <div>
      <PageHeader title={t('pages.settings.title')} subtitle={t('pages.settings.subtitle')} />
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <Card pad={false} className="h-fit lg:col-span-1">
          <nav className="p-2">
            {sections.map((s) => (
              <button key={s.id} onClick={() => setSection(s.id)} data-active={section === s.id ? '1' : '0'} className="nav-item focus-ring w-full">
                <Icon name={s.icon} size={16} className="text-muted" /><span className="flex-1 text-left">{t(`settings.sections.${s.id}`)}</span>
              </button>
            ))}
          </nav>
        </Card>
        <div className="lg:col-span-3">
          {section === 'general' && <GeneralSection canEdit={can(P.SETTINGS_UPDATE)} />}
          {section === 'appearance' && <AppearanceSection />}
          {section === 'notifications' && <NotificationsSection />}
          {section === 'account' && <AccountSection />}
          {section === 'security' && <SecuritySection />}
        </div>
      </div>
    </div>
  );
}

function GeneralSection({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const { t } = useTranslation();
  const { data } = useQuery({ queryKey: ['school', 'current'], queryFn: () => get<any>('/schools/current') });
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (data) setForm(data); }, [data]);

  const save = async () => {
    setSaving(true);
    try {
      await patch('/schools/current', {
        name: form.name, type: form.type, phone: form.phone, email: form.email, address: form.address, wilaya: form.wilaya,
        currency: form.currency, locale: form.locale, dateFormat: form.dateFormat,
        firstDayOfWeek: Number(form.firstDayOfWeek), payrollCoefficient: Number(form.payrollCoefficient),
      });
      qc.invalidateQueries({ queryKey: ['school'] }); toast(t('settings.general.saved'));
    } catch (e) { toast(apiErrorMessage(e), 'danger'); } finally { setSaving(false); }
  };
  if (!data) return null;
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  return (
    <Card>
      <SectionTitle icon="building" title={t('settings.general.title')} subtitle={t('settings.general.subtitle')} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <FormField label={t('settings.general.name')}><input className="field focus-ring" value={form.name || ''} disabled={!canEdit} onChange={(e) => set('name', e.target.value)} /></FormField>
        <FormField label={t('settings.general.type')}><input className="field focus-ring" value={form.type || ''} disabled={!canEdit} onChange={(e) => set('type', e.target.value)} /></FormField>
        <FormField label={t('settings.general.phone')}><input className="field focus-ring" value={form.phone || ''} disabled={!canEdit} onChange={(e) => set('phone', e.target.value)} /></FormField>
        <FormField label={t('settings.general.email')}><input className="field focus-ring" value={form.email || ''} disabled={!canEdit} onChange={(e) => set('email', e.target.value)} /></FormField>
        <FormField label={t('settings.general.address')}><input className="field focus-ring" value={form.address || ''} disabled={!canEdit} onChange={(e) => set('address', e.target.value)} /></FormField>
        <FormField label={t('settings.general.wilaya')}><input className="field focus-ring" value={form.wilaya || ''} disabled={!canEdit} onChange={(e) => set('wilaya', e.target.value)} /></FormField>
        <FormField label={t('settings.general.currency')}><input className="field focus-ring" value={form.currency || ''} disabled={!canEdit} onChange={(e) => set('currency', e.target.value)} /></FormField>
        <FormField label={t('settings.general.payrollCoefficient')} hint={t('settings.general.payrollCoefficientHint')}><input className="field focus-ring tnum" type="number" step="0.1" value={form.payrollCoefficient ?? ''} disabled={!canEdit} onChange={(e) => set('payrollCoefficient', e.target.value)} /></FormField>
      </div>
      {canEdit && <div className="flex justify-end mt-4"><Button variant="primary" icon="save" onClick={save} disabled={saving}>{saving ? t('common.saving') : t('common.save')}</Button></div>}
    </Card>
  );
}

function AppearanceSection() {
  const prefs = usePrefs();
  const { t } = useTranslation();
  return (
    <Card>
      <SectionTitle icon="sun" title={t('settings.appearance.title')} subtitle={t('settings.appearance.subtitle')} />
      <div className="space-y-4">
        <FormField label={t('settings.appearance.theme')}><Segmented value={prefs.theme} onChange={(v) => prefs.set('theme', v)} options={[{ value: 'light', label: t('settings.appearance.light') }, { value: 'dark', label: t('settings.appearance.dark') }]} /></FormField>
        <FormField label={t('settings.appearance.accent')}>
          <div className="flex items-center gap-2">
            {(['indigo', 'blue', 'violet', 'emerald', 'rose'] as const).map((a) => {
              const map: Record<string, string> = { indigo: '#6366f1', blue: '#0ea5e9', violet: '#8b5cf6', emerald: '#10b981', rose: '#f43f5e' };
              return <button key={a} onClick={() => prefs.set('accent', a)} className="w-8 h-8 rounded-full ring-line" style={{ background: map[a], outline: prefs.accent === a ? '2px solid var(--c-fg)' : 'none', outlineOffset: 2 }} />;
            })}
          </div>
        </FormField>
        <FormField label={t('settings.appearance.density')}><Segmented value={prefs.density} onChange={(v) => prefs.set('density', v)} options={[{ value: 'comfortable', label: t('settings.appearance.comfortable') }, { value: 'compact', label: t('settings.appearance.compact') }]} /></FormField>
        <FormField label={t('settings.appearance.radius')}><Segmented value={prefs.radius} onChange={(v) => prefs.set('radius', v)} options={[{ value: 'sharp', label: t('settings.appearance.sharp') }, { value: 'default', label: t('settings.appearance.default') }, { value: 'round', label: t('settings.appearance.round') }]} /></FormField>
        <FormField label={t('settings.appearance.sidebar')}><Segmented value={prefs.sidebar} onChange={(v) => prefs.set('sidebar', v)} options={[{ value: 'grouped', label: t('settings.appearance.grouped') }, { value: 'flat', label: t('settings.appearance.flat') }, { value: 'compact', label: t('settings.appearance.compactSidebar') }]} /></FormField>
        <FormField label={t('settings.appearance.language')}><Segmented value={prefs.lang} onChange={(v) => prefs.set('lang', v)} options={[{ value: 'fr', label: 'Français' }, { value: 'ar', label: 'العربية' }, { value: 'en', label: 'English' }]} /></FormField>
      </div>
    </Card>
  );
}

function NotificationsSection() {
  const qc = useQueryClient();
  const { t } = useTranslation();
  const { data } = useQuery({ queryKey: ['notification-settings'], queryFn: () => get<any>('/notification-settings') });
  const [prefs, setPrefs] = useState<any>({});
  useEffect(() => { if (data) setPrefs(data); }, [data]);
  const update = async (next: any) => {
    setPrefs(next);
    try { await put('/notification-settings', next); } catch (e) { toast(apiErrorMessage(e), 'danger'); }
  };
  const ITEMS = [
    { key: 'general', label: t('settings.notifications.general'), desc: t('settings.notifications.generalDesc') },
    { key: 'attendanceAlerts', label: t('settings.notifications.attendanceAlerts'), desc: t('settings.notifications.attendanceAlertsDesc') },
    { key: 'paymentReminders', label: t('settings.notifications.paymentReminders'), desc: t('settings.notifications.paymentRemindersDesc') },
    { key: 'weeklyReport', label: t('settings.notifications.weeklyReport'), desc: t('settings.notifications.weeklyReportDesc') },
  ];
  return (
    <Card>
      <SectionTitle icon="bell" title={t('settings.notifications.title')} subtitle={t('settings.notifications.subtitle')} />
      <div className="space-y-1">
        {ITEMS.map((it) => (
          <div key={it.key} className="flex items-center justify-between py-3 border-b border-border last:border-0">
            <div><p className="text-[13.5px] font-medium text-fg">{it.label}</p><p className="text-[12px] text-muted">{it.desc}</p></div>
            <Switch checked={!!prefs[it.key]} onChange={(v) => update({ ...prefs, [it.key]: v })} />
          </div>
        ))}
      </div>
    </Card>
  );
}

function AccountSection() {
  const { user, setUser } = useAuth();
  const { t } = useTranslation();
  const [form, setForm] = useState({ firstName: user?.firstName || '', lastName: user?.lastName || '', phone: user?.phone || '' });
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    try { const u = await patch<any>('/auth/me', form); setUser(u); toast(t('settings.account.saved')); }
    catch (e) { toast(apiErrorMessage(e), 'danger'); } finally { setSaving(false); }
  };
  return (
    <Card>
      <SectionTitle icon="user" title={t('settings.account.title')} subtitle={t('settings.account.subtitle')} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <FormField label={t('settings.account.firstName')}><input className="field focus-ring" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></FormField>
        <FormField label={t('settings.account.lastName')}><input className="field focus-ring" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></FormField>
        <FormField label={t('settings.account.email')}><input className="field focus-ring" value={user?.email || ''} disabled /></FormField>
        <FormField label={t('settings.account.phone')}><input className="field focus-ring" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></FormField>
      </div>
      <div className="flex justify-end mt-4"><Button variant="primary" icon="save" onClick={save} disabled={saving}>{t('common.save')}</Button></div>
    </Card>
  );
}

function SecuritySection() {
  const qc = useQueryClient();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const can = useCan();
  const [pwOpen, setPwOpen] = useState(false);
  const { data: sessions } = useQuery({ queryKey: ['auth', 'sessions'], queryFn: () => get<any[]>('/auth/sessions') });
  const revoke = async (id: string) => {
    try { await del(`/auth/sessions/${id}`); qc.invalidateQueries({ queryKey: ['auth', 'sessions'] }); toast(t('settings.security.revoked')); }
    catch (e) { toast(apiErrorMessage(e), 'danger'); }
  };
  return (
    <div className="space-y-4">
      <Card>
        <SectionTitle icon="lock" title={t('settings.security.passwordTitle')} subtitle={t('settings.security.passwordSub')}
          action={<Button variant="secondary" icon="lock" onClick={() => setPwOpen(true)}>{t('settings.security.change')}</Button>} />
      </Card>
      <Card>
        <SectionTitle icon="monitor" title={t('settings.security.sessionsTitle')} subtitle={t('settings.security.sessionsSub')} />
        <div className="space-y-1">
          {(sessions || []).map((s) => (
            <div key={s.id} className="flex items-center justify-between py-2.5 border-b border-border last:border-0">
              <div><p className="text-[13px] font-medium text-fg">{s.deviceInfo || t('settings.security.unknownDevice')}</p><p className="text-[12px] text-subtle">{s.ip || '—'} · {fmtDate(s.createdAt)}</p></div>
              <Button size="sm" variant="ghost" className="text-danger" onClick={() => revoke(s.id)}>{t('settings.security.revoke')}</Button>
            </div>
          ))}
          {(!sessions || !sessions.length) && <p className="text-[13px] text-muted">{t('settings.security.noSessions')}</p>}
        </div>
      </Card>
      {can(P.AUDIT_READ) && (
        <Card>
          <SectionTitle icon="file-text" title={t('settings.security.auditTitle')} subtitle={t('settings.security.auditSub')}
            action={<Button variant="secondary" icon="arrow-right" onClick={() => navigate('/audit')}>{t('common.open')}</Button>} />
        </Card>
      )}
      <PasswordModal open={pwOpen} onClose={() => setPwOpen(false)} />
    </div>
  );
}

function PasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (open) { setCur(''); setNext(''); } }, [open]);
  const submit = async () => {
    if (next.length < 8) { toast(t('settings.security.passwordTooShort'), 'danger'); return; }
    setSaving(true);
    try { await patch('/auth/me/password', { currentPassword: cur, newPassword: next }); toast(t('settings.security.passwordChanged')); onClose(); }
    catch (e) { toast(apiErrorMessage(e), 'danger'); } finally { setSaving(false); }
  };
  return (
    <Modal open={open} onClose={onClose} size="sm" icon="lock" title={t('settings.security.changePassword')}
      footer={<><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" icon="check" onClick={submit} disabled={saving}>{t('settings.security.modify')}</Button></>}>
      <FormField label={t('settings.security.currentPassword')} required><input className="field focus-ring" type="password" value={cur} onChange={(e) => setCur(e.target.value)} /></FormField>
      <FormField label={t('settings.security.newPassword')} required hint={t('settings.security.newPasswordHint')}><input className="field focus-ring" type="password" value={next} onChange={(e) => setNext(e.target.value)} /></FormField>
    </Modal>
  );
}
