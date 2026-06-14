import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Avatar, Menu, PageLoader } from '../components/ui';
import { Icon } from '../components/Icon';
import { get, post } from '../lib/api';
import { useAuth } from '../stores/auth';
import { usePrefs } from '../stores/prefs';
import { PortalMe } from '../features/portal/portalApi';

const TABS = [
  { to: '/portal', labelKey: 'portal.home', icon: 'layout-dashboard', end: true },
  { to: '/portal/schedule', labelKey: 'portal.schedule', icon: 'calendar-days' },
  { to: '/portal/payments', labelKey: 'portal.payments', icon: 'wallet' },
  { to: '/portal/attendance', labelKey: 'portal.attendance', icon: 'clipboard-check' },
];

export function PortalLayout() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { t } = useTranslation();
  const { user, activeSchoolId, memberships, logout } = useAuth();
  const prefs = usePrefs();
  const school = memberships.find((m) => m.schoolId === activeSchoolId);

  const { isLoading } = useQuery({ queryKey: ['portal', 'me', activeSchoolId], queryFn: () => get<PortalMe>('/portal/me'), enabled: !!activeSchoolId });

  const doLogout = async () => {
    try { await post('/auth/logout', { refreshToken: useAuth.getState().refreshToken }); } catch { /* ignore */ }
    logout(); qc.clear(); navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--c-bg)' }}>
      <header className="flex items-center gap-3 h-[57px] px-4 sm:px-6 border-b border-border bg-surface flex-shrink-0">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-[9px]" style={{ background: 'linear-gradient(145deg, var(--c-primary), color-mix(in oklab, var(--c-primary) 60%, #000))' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" /><path d="M22 10v6M6 12.5V16a6 3 0 0 0 12 0v-3.5" /></svg>
        </span>
        <div className="leading-tight"><p className="text-[14px] font-semibold text-fg">{t('portal.familySpace')}</p><p className="text-[11px] text-subtle">{school?.schoolName}</p></div>
        <div className="flex-1" />
        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => prefs.set('theme', prefs.theme === 'dark' ? 'light' : 'dark')} aria-label={t('common.theme')}><Icon name={prefs.theme === 'dark' ? 'sun' : 'moon'} size={17} /></button>
        <Menu align="right" trigger={
          <button className="flex items-center gap-2 pl-1 pr-1.5 h-9 rounded-[var(--r-md)] hover:bg-surface2"><Avatar name={`${user?.firstName} ${user?.lastName}`} size={28} /><Icon name="chevron-down" size={14} className="text-subtle" /></button>
        } items={[{ icon: 'log-out', label: t('portal.logout'), danger: true, onClick: doLogout }]} />
      </header>

      <div className="border-b border-border bg-surface px-4 sm:px-6">
        <div className="max-w-[900px] mx-auto flex items-center gap-1 overflow-x-auto">
          {TABS.map((tab) => (
            <NavLink key={tab.to} to={tab.to} end={tab.end}
              className={({ isActive }) => `relative px-3.5 py-3 text-[13.5px] font-medium flex items-center gap-1.5 whitespace-nowrap ${isActive ? 'text-fg' : 'text-muted hover:text-fg'}`}>
              {({ isActive }) => (<>
                <Icon name={tab.icon} size={15} />{t(tab.labelKey)}
                {isActive && <span className="absolute left-0 right-0 -bottom-px h-0.5 bg-primary rounded-full" />}
              </>)}
            </NavLink>
          ))}
        </div>
      </div>

      <main className="flex-1 overflow-y-auto">
        <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-5">
          {isLoading ? <PageLoader /> : <Outlet />}
        </div>
      </main>
    </div>
  );
}
