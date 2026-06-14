import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Avatar, Button, Drawer, Menu, PageLoader, Segmented,
} from '../components/ui';
import { Icon } from '../components/Icon';
import { get, patch, post } from '../lib/api';
import { P } from '../lib/permissions';
import { keys } from '../lib/queryClient';
import { timeAgo } from '../lib/utils';
import { useAuth, useCan } from '../stores/auth';
import { usePrefs } from '../stores/prefs';

interface NavItem { to: string; labelKey: string; icon: string; perm: string }
const NAV_GROUPS: { groupKey: string; items: NavItem[] }[] = [
  { groupKey: 'groups.pilotage', items: [
    { to: '/', labelKey: 'nav.dashboard', icon: 'layout-dashboard', perm: P.DASHBOARD_READ },
    { to: '/finance', labelKey: 'nav.finance', icon: 'wallet', perm: P.FINANCE_READ },
  ] },
  { groupKey: 'groups.pedagogie', items: [
    { to: '/students', labelKey: 'nav.students', icon: 'users', perm: P.STUDENTS_READ },
    { to: '/attendance', labelKey: 'nav.attendance', icon: 'clipboard-check', perm: P.ATTENDANCE_READ },
    { to: '/schedule', labelKey: 'nav.schedule', icon: 'calendar-days', perm: P.SCHEDULE_READ },
    { to: '/subjects', labelKey: 'nav.subjects', icon: 'book-open', perm: P.SUBJECTS_READ },
  ] },
  { groupKey: 'groups.ressources', items: [
    { to: '/teachers', labelKey: 'nav.teachers', icon: 'graduation-cap', perm: P.TEACHERS_READ },
    { to: '/rooms', labelKey: 'nav.rooms', icon: 'door-open', perm: P.ROOMS_READ },
  ] },
];

function Logo({ size = 30 }: { size?: number }) {
  return (
    <span className="inline-flex items-center justify-center flex-shrink-0 rounded-[9px]" style={{ width: size, height: size, background: 'linear-gradient(145deg, var(--c-primary), color-mix(in oklab, var(--c-primary) 60%, #000))', boxShadow: 'var(--shadow-xs)' }}>
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
        <path d="M22 10v6M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
      </svg>
    </span>
  );
}

function NavLinks({ compact, flat, onNavigate }: { compact?: boolean; flat?: boolean; onNavigate: (to: string) => void }) {
  const can = useCan();
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const isActive = (to: string) => (to === '/' ? pathname === '/' : pathname.startsWith(to));
  return (
    <>
      {NAV_GROUPS.map((g) => {
        const items = g.items.filter((i) => can(i.perm));
        if (!items.length) return null;
        return (
          <div key={g.groupKey} className="mb-1">
            {!compact && !flat && <p className="nav-sect">{t(g.groupKey)}</p>}
            <div className="flex flex-col gap-0.5">
              {items.map((item) => (
                <button key={item.to} className="nav-item focus-ring" data-active={isActive(item.to) ? '1' : '0'} onClick={() => onNavigate(item.to)} title={compact ? t(item.labelKey) : undefined}>
                  <Icon name={item.icon} size={17} className="nav-ico text-muted flex-shrink-0" />
                  {!compact && <span className="flex-1 truncate text-left">{t(item.labelKey)}</span>}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}

function Sidebar({ schoolName }: { schoolName: string }) {
  const prefs = usePrefs();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const compact = prefs.sidebar === 'compact';
  const flat = prefs.sidebar === 'flat';
  const can = useCan();
  return (
    <aside className="hidden md:flex flex-col bg-sidebar border-r border-border flex-shrink-0 transition-all" style={{ width: compact ? 68 : 244 }}>
      <div className={`flex items-center gap-2.5 px-3.5 h-[57px] border-b border-border flex-shrink-0 ${compact ? 'justify-center px-0' : ''}`}>
        <Logo size={30} />
        {!compact && (
          <div className="min-w-0 leading-tight">
            <p className="text-[14px] font-semibold text-fg truncate">Scolaris</p>
            <p className="text-[11px] text-subtle truncate">{schoolName}</p>
          </div>
        )}
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-3">
        <NavLinks compact={compact} flat={flat} onNavigate={navigate} />
      </nav>
      {can(P.SETTINGS_READ) && (
        <div className="px-3 py-3 border-t border-border flex-shrink-0">
          <button className="nav-item focus-ring" data-active={pathname.startsWith('/settings') ? '1' : '0'} onClick={() => navigate('/settings')} title={compact ? t('nav.settings') : undefined}>
            <Icon name="settings" size={17} className="nav-ico text-muted flex-shrink-0" />
            {!compact && <span className="flex-1 truncate text-left">{t('nav.settings')}</span>}
          </button>
        </div>
      )}
    </aside>
  );
}

function MobileNav({ open, onClose, schoolName }: { open: boolean; onClose: () => void; schoolName: string }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  if (!open) return null;
  const go = (to: string) => { navigate(to); onClose(); };
  return (
    <div className="md:hidden fixed inset-0 z-[90] animate-fade" style={{ background: 'var(--c-overlay)' }} onClick={onClose}>
      <div className="h-full w-[270px] bg-sidebar border-r border-border flex flex-col" style={{ animation: 'slide-in-right .24s ease', boxShadow: 'var(--shadow-pop)' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2.5 px-4 h-[57px] border-b border-border">
          <Logo size={30} />
          <div className="leading-tight"><p className="text-[14px] font-semibold text-fg">Scolaris</p><p className="text-[11px] text-subtle">{schoolName}</p></div>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-3">
          <NavLinks onNavigate={go} />
          <div className="mt-1">
            <button className="nav-item" onClick={() => go('/settings')}>
              <Icon name="settings" size={17} className="nav-ico text-muted" /><span className="flex-1 text-left">{t('nav.settings')}</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}

interface SearchResults {
  students: { id: string; label: string; sub: string; color: string }[];
  teachers: { id: string; label: string; sub: string; color: string }[];
  subjects: { id: string; label: string; sub: string; color: string }[];
}

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const can = useCan();
  useEffect(() => { if (open) { setQ(''); setTimeout(() => inputRef.current?.focus(), 30); } }, [open]);

  const { data } = useQuery({
    queryKey: ['search', q],
    queryFn: () => get<SearchResults>('/search', { q }),
    enabled: open && q.trim().length > 0,
  });

  const navItems = NAV_GROUPS.flatMap((g) => g.items).filter((i) => can(i.perm));
  const go = (to: string) => { navigate(to); onClose(); };
  if (!open) return null;
  const hasResults = data && (data.students.length || data.teachers.length || data.subjects.length);
  return (
    <div className="fixed inset-0 z-[120] flex items-start justify-center pt-[12vh] px-4 animate-fade" style={{ background: 'var(--c-overlay)', backdropFilter: 'blur(3px)' }} onClick={onClose}>
      <div className="card w-full max-w-[560px] overflow-hidden animate-pop" style={{ padding: 0, boxShadow: 'var(--shadow-pop)' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-4 h-[52px] border-b border-border">
          <Icon name="search" size={18} className="text-subtle" />
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('shell.commandPlaceholder')} className="flex-1 bg-transparent border-0 outline-none text-[14.5px] text-fg placeholder:text-subtle" />
          <span className="kbd">Esc</span>
        </div>
        <div className="max-h-[52vh] overflow-y-auto py-2">
          {!q.trim() && (
            <div className="px-2 pb-1.5">
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-subtle px-2 py-1.5">{t('shell.goTo')}</p>
              {navItems.map((i) => (
                <button key={i.to} onClick={() => go(i.to)} className="w-full flex items-center gap-3 px-2.5 py-2 rounded-[var(--r-sm)] text-left hover:bg-surface2">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-[var(--r-sm)] text-muted bg-surface2"><Icon name={i.icon} size={15} /></span>
                  <span className="text-[13.5px] text-fg">{t(i.labelKey)}</span>
                </button>
              ))}
            </div>
          )}
          {q.trim() && !hasResults && <p className="text-center text-[13px] text-muted py-8">{t('shell.noResultsFor', { q })}</p>}
          {data && data.students.length > 0 && (
            <Group title={t('shell.students')}>
              {data.students.map((s) => (
                <ResultRow key={s.id} color={s.color} label={s.label} sub={s.sub} onClick={() => go(`/students/${s.id}`)} />
              ))}
            </Group>
          )}
          {data && data.teachers.length > 0 && (
            <Group title={t('shell.teachers')}>
              {data.teachers.map((t) => (
                <ResultRow key={t.id} color={t.color} label={t.label} sub={t.sub} onClick={() => go('/teachers')} />
              ))}
            </Group>
          )}
          {data && data.subjects.length > 0 && (
            <Group title={t('shell.subjects')}>
              {data.subjects.map((s) => (
                <ResultRow key={s.id} color={s.color} label={s.label} sub={s.sub} onClick={() => go('/subjects')} />
              ))}
            </Group>
          )}
        </div>
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="px-2 pb-1.5">
      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-subtle px-2 py-1.5">{title}</p>
      {children}
    </div>
  );
}
function ResultRow({ color, label, sub, onClick }: { color: string; label: string; sub: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 px-2.5 py-2 rounded-[var(--r-sm)] text-left hover:bg-surface2">
      <Avatar name={label} color={color || '#6366f1'} size={26} />
      <span className="flex-1 min-w-0"><span className="text-[13.5px] text-fg">{label}</span>{sub && <span className="text-[12px] text-subtle ml-2">{sub}</span>}</span>
    </button>
  );
}

interface Notif { id: string; type: string; icon: string; tone: string; title: string; body: string; entityType: string | null; entityId: string | null; readAt: string | null; createdAt: string }

// Resolve the deep-link target for a notification: prefer its entity, fall back
// to the notification type's domain. Returns null when nothing relevant to open.
function linkFor(n: Notif): string | null {
  if (n.entityType === 'Student' && n.entityId) return `/students/${n.entityId}`;
  if (n.entityType === 'Payment') return '/finance';
  if (n.entityType === 'ScheduleSlot') return '/schedule';
  if (n.entityType === 'ClassSession') return '/attendance';
  switch (n.type?.split('.')[0]) {
    case 'payment': case 'reminder': return '/finance';
    case 'schedule': return '/schedule';
    case 'attendance': case 'credits': return '/attendance';
    case 'student': return '/students';
    default: return null;
  }
}

function NotificationCenter({ open, onClose }: { open: boolean; onClose: () => void }) {
  const schoolId = useAuth((s) => s.activeSchoolId)!;
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [tab, setTab] = useState('all');
  const { data } = useQuery({
    queryKey: keys.notifications(schoolId),
    queryFn: () => get<{ items: Notif[]; unreadCount: number }>('/notifications'),
    enabled: !!schoolId,
  });
  const items = (data?.items || []).filter((n) => (tab === 'unread' ? !n.readAt : true));
  const markAll = async () => {
    await post('/notifications/read-all');
    qc.invalidateQueries({ queryKey: keys.notifications(schoolId) });
  };
  const onNotifClick = async (n: Notif) => {
    const to = linkFor(n);
    if (!n.readAt) {
      try { await patch(`/notifications/${n.id}/read`); qc.invalidateQueries({ queryKey: keys.notifications(schoolId) }); }
      catch { /* non-blocking: still navigate */ }
    }
    if (to) { onClose(); navigate(to); }
  };
  const TONE: Record<string, string> = { SUCCESS: 'success', DANGER: 'danger', WARNING: 'warning', INFO: 'info', NEUTRAL: 'neutral' };
  return (
    <Drawer open={open} onClose={onClose} title={t('shell.notifications')} subtitle={t('shell.unreadCount', { count: data?.unreadCount ?? 0 })} width={400}
      footer={<><Button variant="ghost" size="sm" onClick={markAll}>{t('shell.markAllRead')}</Button><Button variant="secondary" size="sm" onClick={onClose}>{t('common.close')}</Button></>}>
      <div className="mb-3"><Segmented options={[{ value: 'all', label: t('common.all') }, { value: 'unread', label: t('common.unread') }]} value={tab} onChange={setTab} /></div>
      <div className="flex flex-col gap-1.5 -mx-1">
        {items.map((n) => {
          const to = linkFor(n);
          return (
            <button key={n.id} type="button" disabled={!to} onClick={() => onNotifClick(n)}
              className={`flex items-start gap-3 p-2.5 rounded-[var(--r-md)] text-left w-full hover:bg-surface2 ${to ? 'cursor-pointer' : 'cursor-default'} ${n.readAt ? 'opacity-70' : ''}`}>
              <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full flex-shrink-0 badge-${TONE[n.tone] || 'neutral'}`}><Icon name={n.icon || 'bell'} size={15} /></span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2"><p className="text-[13px] font-semibold text-fg">{n.title}</p>{!n.readAt && <span className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />}</div>
                <p className="text-[12.5px] text-muted mt-0.5 leading-snug">{n.body}</p>
                <p className="text-[11px] text-subtle mt-1">{timeAgo(n.createdAt)}</p>
              </div>
              {to && <Icon name="chevron-right" size={15} className="text-subtle flex-shrink-0 mt-0.5" />}
            </button>
          );
        })}
        {items.length === 0 && <p className="text-center text-[13px] text-muted py-8">{t('shell.noNotifications')}</p>}
      </div>
    </Drawer>
  );
}

const CREATE_ITEMS = [
  { icon: 'user-plus', labelKey: 'shell.createStudent', to: '/students?new=1', perm: P.STUDENTS_CREATE },
  { icon: 'wallet', labelKey: 'shell.recordPayment', to: '/finance?new=1', perm: P.FINANCE_PAYMENTS_RECORD },
  { icon: 'calendar-plus', labelKey: 'shell.newSession', to: '/schedule?new=1', perm: P.SCHEDULE_CREATE },
  { icon: 'book-open', labelKey: 'shell.newSubject', to: '/subjects?new=1', perm: P.SUBJECTS_CREATE },
  { icon: 'graduation-cap', labelKey: 'shell.newTeacher', to: '/teachers?new=1', perm: P.TEACHERS_CREATE },
  { icon: 'door-open', labelKey: 'shell.newRoom', to: '/rooms?new=1', perm: P.ROOMS_CREATE },
];

export function AppShell() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { t } = useTranslation();
  const { user, memberships, activeSchoolId, logout } = useAuth();
  const prefs = usePrefs();
  const can = useCan();
  const [mobileNav, setMobileNav] = useState(false);
  const [cmd, setCmd] = useState(false);
  const [notif, setNotif] = useState(false);

  const school = memberships.find((m) => m.schoolId === activeSchoolId);
  const schoolName = school?.schoolName || t('shell.establishment');

  const { data: notifData } = useQuery({
    queryKey: activeSchoolId ? keys.notifications(activeSchoolId) : ['notifications'],
    queryFn: () => get<{ items: Notif[]; unreadCount: number }>('/notifications'),
    enabled: !!activeSchoolId && can(P.NOTIFICATIONS_READ),
    refetchInterval: 60_000,
  });
  const unread = notifData?.unreadCount ?? 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmd(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const doLogout = async () => {
    try { await post('/auth/logout', { refreshToken: useAuth.getState().refreshToken }); } catch { /* ignore */ }
    logout();
    qc.clear();
    navigate('/login');
  };

  const createItems = CREATE_ITEMS.filter((i) => can(i.perm));

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--c-bg)' }}>
      <Sidebar schoolName={schoolName} />
      <MobileNav open={mobileNav} onClose={() => setMobileNav(false)} schoolName={schoolName} />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex items-center gap-3 h-[57px] px-4 sm:px-5 border-b border-border bg-surface flex-shrink-0 z-30">
          <button className="md:hidden btn btn-ghost btn-icon btn-sm -ml-1" onClick={() => setMobileNav(true)} aria-label={t('common.menu')}><Icon name="menu" size={20} /></button>
          <div className="md:hidden flex items-center gap-2"><Logo size={26} /></div>

          {can(P.SEARCH_READ) && (
            <button onClick={() => setCmd(true)} className="hidden md:flex items-center gap-2.5 h-9 px-3 rounded-[var(--r-md)] border border-border-strong bg-surface2 text-muted hover:bg-surface3 transition-colors focus-ring min-w-[300px] max-w-[420px] flex-1">
              <Icon name="search" size={16} />
              <span className="text-[13px] flex-1 text-left">{t('common.searchPlaceholder')}</span>
              <span className="flex items-center gap-1"><span className="kbd">⌘</span><span className="kbd">K</span></span>
            </button>
          )}

          <div className="flex-1 md:flex-none" />

          <div className="flex items-center gap-1">
            {createItems.length > 0 && (
              <Menu align="right" trigger={<button className="btn btn-secondary btn-sm focus-ring hidden sm:inline-flex"><Icon name="plus" size={15} /><span className="hidden lg:inline">{t('common.create')}</span><Icon name="chevron-down" size={13} className="text-subtle hidden lg:inline -ml-1" /></button>}
                items={createItems.map((i) => ({ icon: i.icon, label: t(i.labelKey), onClick: () => navigate(i.to) }))} />
            )}
            {can(P.SEARCH_READ) && <button className="btn btn-ghost btn-icon btn-sm focus-ring md:hidden" onClick={() => setCmd(true)} aria-label={t('common.search')}><Icon name="search" size={18} /></button>}
            <Menu align="right" trigger={<button className="btn btn-ghost btn-sm focus-ring" aria-label={t('common.language')}><Icon name="globe" size={16} /><span className="hidden lg:inline uppercase">{prefs.lang}</span></button>}
              items={[
                { icon: prefs.lang === 'fr' ? 'check' : undefined, label: 'Français', onClick: () => prefs.set('lang', 'fr') },
                { icon: prefs.lang === 'ar' ? 'check' : undefined, label: 'العربية', onClick: () => prefs.set('lang', 'ar') },
                { icon: prefs.lang === 'en' ? 'check' : undefined, label: 'English', onClick: () => prefs.set('lang', 'en') },
              ]} />
            <button className="btn btn-ghost btn-icon btn-sm focus-ring" onClick={() => prefs.set('theme', prefs.theme === 'dark' ? 'light' : 'dark')} aria-label={t('common.theme')}><Icon name={prefs.theme === 'dark' ? 'sun' : 'moon'} size={17} /></button>
            {can(P.NOTIFICATIONS_READ) && (
              <button className="btn btn-ghost btn-icon btn-sm focus-ring relative" onClick={() => setNotif(true)} aria-label={t('shell.notifications')}>
                <Icon name="bell" size={17} />
                {unread > 0 && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-danger ring-2 ring-[var(--c-surface)]" />}
              </button>
            )}
            <Menu align="right" trigger={
              <button className="flex items-center gap-2 pl-1 pr-1.5 h-9 rounded-[var(--r-md)] hover:bg-surface2 transition-colors focus-ring ml-0.5">
                <Avatar name={`${user?.firstName} ${user?.lastName}`} color="#6366f1" size={28} />
                <div className="hidden xl:block text-left leading-tight"><p className="text-[12.5px] font-semibold text-fg">{user?.firstName} {user?.lastName?.[0]}.</p><p className="text-[11px] text-subtle">{school?.role || ''}</p></div>
                <Icon name="chevron-down" size={14} className="text-subtle hidden xl:block" />
              </button>
            } items={[
              ...(can(P.SETTINGS_READ) ? [{ icon: 'settings', label: t('nav.settings'), onClick: () => navigate('/settings') }] : []),
              ...(memberships.length > 1 ? [{ icon: 'arrow-right-left', label: t('common.switchSchool'), onClick: () => navigate('/select-school') }] : []),
              { divider: true },
              { icon: 'log-out', label: t('common.logout'), danger: true, onClick: doLogout },
            ]} />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 sm:py-6">
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>

      <CommandPalette open={cmd} onClose={() => setCmd(false)} />
      <NotificationCenter open={notif} onClose={() => setNotif(false)} />
    </div>
  );
}
