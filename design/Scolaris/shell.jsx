/* ============================================================
   SCOLARIS — app shell: sidebar, topbar, command palette,
   notification center, mobile navigation. Brand mark + tenant.
   ============================================================ */
const { useState: useShState, useEffect: useShEffect, useRef: useShRef } = React;

/* ---- Brand mark ---- */
function Logo({ size = 30 }) {
  return (
    <span className="inline-flex items-center justify-center flex-shrink-0 rounded-[9px]" style={{ width: size, height: size, background: 'linear-gradient(145deg, var(--c-primary), color-mix(in oklab, var(--c-primary) 60%, #000))', boxShadow: 'var(--shadow-xs)' }}>
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
        <path d="M22 10v6M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
      </svg>
    </span>
  );
}

const NAV_GROUPS = [
  { label: 'Pilotage', items: [
    { id: 'dashboard', label: 'Tableau de bord', icon: 'layout-dashboard' },
    { id: 'finance', label: 'Finance', icon: 'wallet' },
  ] },
  { label: 'Pédagogie', items: [
    { id: 'students', label: 'Élèves', icon: 'users', badge: () => KPI.students },
    { id: 'attendance', label: 'Présence', icon: 'clipboard-check' },
    { id: 'schedule', label: 'Emploi du temps', icon: 'calendar-days' },
    { id: 'subjects', label: 'Matières & Groupes', icon: 'book-open' },
  ] },
  { label: 'Ressources', items: [
    { id: 'teachers', label: 'Enseignants', icon: 'graduation-cap' },
    { id: 'rooms', label: 'Salles', icon: 'door-open' },
  ] },
];
const ALL_NAV = NAV_GROUPS.flatMap((g) => g.items);
const routeTitle = (r) => (ALL_NAV.find((i) => i.id === r) || {}).label || (r === 'student' ? 'Profil élève' : r === 'settings' ? 'Paramètres' : 'Scolaris');

/* ---- Sidebar ---- */
function Sidebar({ route, onNavigate, style, onOpenSettings }) {
  const compact = style === 'compact';
  const flat = style === 'flat';
  const isActive = (id) => route === id || (id === 'students' && route === 'student');
  const NavBtn = (item) => {
    const active = isActive(item.id);
    const badge = item.badge ? item.badge() : null;
    return (
      <button key={item.id} className="nav-item focus-ring" data-active={active ? '1' : '0'} onClick={() => onNavigate(item.id)} title={compact ? item.label : undefined}>
        <Icon name={item.icon} size={17} className="nav-ico text-muted flex-shrink-0" />
        {!compact && <span className="flex-1 truncate">{item.label}</span>}
        {!compact && badge != null && <span className="text-[11px] font-semibold text-subtle tnum">{badge}</span>}
      </button>
    );
  };
  return (
    <aside className="hidden md:flex flex-col bg-sidebar border-r border-border flex-shrink-0 transition-all" style={{ width: compact ? 68 : 244 }}>
      {/* tenant header */}
      <div className={`flex items-center gap-2.5 px-3.5 h-[57px] border-b border-border flex-shrink-0 ${compact ? 'justify-center px-0' : ''}`}>
        <Logo size={30} />
        {!compact && (
          <div className="min-w-0 leading-tight">
            <p className="text-[14px] font-semibold text-fg truncate">Scolaris</p>
            <p className="text-[11px] text-subtle truncate">Lycée Al-Farabi</p>
          </div>
        )}
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-3">
        {NAV_GROUPS.map((g) => (
          <div key={g.label} className="mb-1">
            {!compact && !flat && <p className="nav-sect">{g.label}</p>}
            {(!compact && flat) && <div className="h-2" />}
            <div className="flex flex-col gap-0.5">{g.items.map(NavBtn)}</div>
          </div>
        ))}
      </nav>
      <div className="px-3 py-3 border-t border-border flex-shrink-0">
        <button className="nav-item focus-ring" data-active={route === 'settings' ? '1' : '0'} onClick={() => onNavigate('settings')} title={compact ? 'Paramètres' : undefined}>
          <Icon name="settings" size={17} className="nav-ico text-muted flex-shrink-0" />
          {!compact && <span className="flex-1 truncate">Paramètres</span>}
        </button>
      </div>
    </aside>
  );
}

/* ---- Mobile slide-over nav ---- */
function MobileNav({ open, onClose, route, onNavigate }) {
  if (!open) return null;
  const isActive = (id) => route === id || (id === 'students' && route === 'student');
  return (
    <div className="md:hidden fixed inset-0 z-[90] animate-fade" style={{ background: 'var(--c-overlay)' }} onClick={onClose}>
      <div className="h-full w-[270px] bg-sidebar border-r border-border flex flex-col" style={{ animation: 'slide-in-right .24s ease', boxShadow: 'var(--shadow-pop)' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2.5 px-4 h-[57px] border-b border-border">
          <Logo size={30} />
          <div className="leading-tight"><p className="text-[14px] font-semibold text-fg">Scolaris</p><p className="text-[11px] text-subtle">Lycée Al-Farabi</p></div>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-3">
          {NAV_GROUPS.map((g) => (
            <div key={g.label} className="mb-1">
              <p className="nav-sect">{g.label}</p>
              <div className="flex flex-col gap-0.5">
                {g.items.map((item) => (
                  <button key={item.id} className="nav-item" data-active={isActive(item.id) ? '1' : '0'} onClick={() => { onNavigate(item.id); onClose(); }}>
                    <Icon name={item.icon} size={17} className="nav-ico text-muted" /><span className="flex-1 truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="px-3 py-3 border-t border-border">
          <button className="nav-item" data-active={route === 'settings' ? '1' : '0'} onClick={() => { onNavigate('settings'); onClose(); }}>
            <Icon name="settings" size={17} className="nav-ico text-muted" /><span>Paramètres</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---- Language switcher ---- */
const LANGS = [{ code: 'fr', label: 'Français', flag: 'FR' }, { code: 'ar', label: 'العربية', flag: 'AR' }, { code: 'en', label: 'English', flag: 'EN' }];
function LangSwitcher() {
  const [lang, setLang] = useShState('fr');
  const cur = LANGS.find((l) => l.code === lang);
  return (
    <Menu align="right" trigger={
      <button className="btn btn-ghost btn-sm focus-ring" aria-label="Langue"><Icon name="globe" size={16} /><span className="hidden lg:inline">{cur.flag}</span><Icon name="chevron-down" size={13} className="hidden lg:inline -ml-1 text-subtle" /></button>
    } items={LANGS.map((l) => ({ icon: lang === l.code ? 'check' : undefined, label: l.label, onClick: () => setLang(l.code) }))} />
  );
}

/* ---- Topbar ---- */
function Topbar({ onMenu, onOpenCommand, onOpenNotif, theme, onToggleTheme, route, onCreate }) {
  const unread = NOTIFICATIONS.filter((n) => n.unread).length;
  return (
    <header className="flex items-center gap-3 h-[57px] px-4 sm:px-5 border-b border-border bg-surface flex-shrink-0 z-30">
      <button className="md:hidden btn btn-ghost btn-icon btn-sm -ml-1" onClick={onMenu} aria-label="Menu"><Icon name="menu" size={20} /></button>
      <div className="md:hidden flex items-center gap-2"><Logo size={26} /><span className="font-semibold text-[14px]">{routeTitle(route)}</span></div>

      {/* command/search trigger */}
      <button onClick={onOpenCommand} className="hidden md:flex items-center gap-2.5 h-9 px-3 rounded-[var(--r-md)] border border-border-strong bg-surface2 text-muted hover:bg-surface3 transition-colors focus-ring min-w-[300px] max-w-[420px] flex-1">
        <Icon name="search" size={16} />
        <span className="text-[13px] flex-1 text-left">Rechercher élèves, paiements, séances…</span>
        <span className="flex items-center gap-1"><span className="kbd">⌘</span><span className="kbd">K</span></span>
      </button>

      <div className="flex-1 md:flex-none" />

      <div className="flex items-center gap-1">
        <Menu align="right" trigger={<button className="btn btn-secondary btn-sm focus-ring hidden sm:inline-flex"><Icon name="plus" size={15} /><span className="hidden lg:inline">Créer</span><Icon name="chevron-down" size={13} className="text-subtle hidden lg:inline -ml-1" /></button>}
          items={[
            { icon: 'user-plus', label: 'Nouvel élève', onClick: () => onCreate('add-student') },
            { icon: 'wallet', label: 'Enregistrer un paiement', onClick: () => onCreate('add-payment') },
            { icon: 'calendar-plus', label: 'Nouvelle séance', onClick: () => onCreate('add-session') },
            { divider: true },
            { icon: 'book-open', label: 'Nouvelle matière', onClick: () => onCreate('add-subject') },
            { icon: 'graduation-cap', label: 'Nouvel enseignant', onClick: () => onCreate('add-teacher') },
            { icon: 'door-open', label: 'Nouvelle salle', onClick: () => onCreate('add-room') },
          ]} />
        <button className="btn btn-ghost btn-icon btn-sm focus-ring md:hidden" onClick={onOpenCommand} aria-label="Rechercher"><Icon name="search" size={18} /></button>
        <LangSwitcher />
        <button className="btn btn-ghost btn-icon btn-sm focus-ring" onClick={onToggleTheme} aria-label="Thème"><Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} /></button>
        <button className="btn btn-ghost btn-icon btn-sm focus-ring relative" onClick={onOpenNotif} aria-label="Notifications">
          <Icon name="bell" size={17} />
          {unread > 0 && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-danger ring-2 ring-[var(--c-surface)]" />}
        </button>
        <Menu align="right" trigger={
          <button className="flex items-center gap-2 pl-1 pr-1.5 h-9 rounded-[var(--r-md)] hover:bg-surface2 transition-colors focus-ring ml-0.5">
            <Avatar name="Yacine Admin" color="#6366f1" size={28} />
            <div className="hidden xl:block text-left leading-tight"><p className="text-[12.5px] font-semibold text-fg">Y. Mansouri</p><p className="text-[11px] text-subtle">Administrateur</p></div>
            <Icon name="chevron-down" size={14} className="text-subtle hidden xl:block" />
          </button>
        } items={[
          { icon: 'user', label: 'Mon profil' },
          { icon: 'settings', label: 'Paramètres du compte' },
          { icon: 'arrow-right-left', label: 'Changer d\'établissement' },
          { divider: true },
          { icon: 'log-out', label: 'Déconnexion', danger: true },
        ]} />
      </div>
    </header>
  );
}

function fireCmd(name) { window.dispatchEvent(new CustomEvent('scolaris:cmd', { detail: { name } })); }

/* ---- Command palette ---- */
function CommandPalette({ open, onClose, onNavigate }) {
  const [q, setQ] = useShState('');
  const inputRef = useShRef(null);
  const [active, setActive] = useShState(0);
  useShEffect(() => { if (open) { setQ(''); setActive(0); setTimeout(() => inputRef.current && inputRef.current.focus(), 30); } }, [open]);

  const nav = ALL_NAV.concat([{ id: 'settings', label: 'Paramètres', icon: 'settings' }]).map((i) => ({ group: 'Aller à', icon: i.icon, label: i.label, action: () => { onNavigate(i.id); onClose(); } }));
  const actions = [
    { group: 'Actions', icon: 'user-plus', label: 'Ajouter un élève', action: () => { onNavigate('students'); setTimeout(() => fireCmd('add-student'), 80); onClose(); } },
    { group: 'Actions', icon: 'clipboard-check', label: 'Marquer la présence', action: () => { onNavigate('attendance'); onClose(); } },
    { group: 'Actions', icon: 'wallet', label: 'Enregistrer un paiement', action: () => { onNavigate('finance'); setTimeout(() => fireCmd('add-payment'), 80); onClose(); } },
    { group: 'Actions', icon: 'calendar-plus', label: 'Ajouter une séance', action: () => { onNavigate('schedule'); setTimeout(() => fireCmd('add-session'), 80); onClose(); } },
    { group: 'Actions', icon: 'book-open', label: 'Nouvelle matière', action: () => { onNavigate('subjects'); setTimeout(() => fireCmd('add-subject'), 80); onClose(); } },
    { group: 'Actions', icon: 'graduation-cap', label: 'Nouvel enseignant', action: () => { onNavigate('teachers'); setTimeout(() => fireCmd('add-teacher'), 80); onClose(); } },
    { group: 'Actions', icon: 'door-open', label: 'Nouvelle salle', action: () => { onNavigate('rooms'); setTimeout(() => fireCmd('add-room'), 80); onClose(); } },
  ];
  const students = STUDENTS.slice(0, 30).map((s) => ({ group: 'Élèves', icon: 'user', label: `${s.first} ${s.last}`, sub: s.matricule, color: s.color, action: () => { onNavigate('student'); onClose(); } }));
  const all = [...actions, ...nav, ...students];
  const filtered = q.trim() ? all.filter((i) => (i.label + (i.sub || '')).toLowerCase().includes(q.toLowerCase())).slice(0, 9) : [...actions, ...nav].slice(0, 8);
  const groups = filtered.reduce((acc, it) => { (acc[it.group] = acc[it.group] || []).push(it); return acc; }, {});

  useShEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(filtered.length - 1, a + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
      else if (e.key === 'Enter') { e.preventDefault(); filtered[active] && filtered[active].action(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, active, onClose]);

  if (!open) return null;
  let idx = -1;
  return (
    <div className="fixed inset-0 z-[120] flex items-start justify-center pt-[12vh] px-4 animate-fade" style={{ background: 'var(--c-overlay)', backdropFilter: 'blur(3px)' }} onClick={onClose}>
      <div className="card w-full max-w-[560px] overflow-hidden animate-pop" style={{ padding: 0, boxShadow: 'var(--shadow-pop)' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-4 h-[52px] border-b border-border">
          <Icon name="search" size={18} className="text-subtle" />
          <input ref={inputRef} value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }} placeholder="Tapez une commande ou recherchez…" className="flex-1 bg-transparent border-0 outline-none text-[14.5px] text-fg placeholder:text-subtle" />
          <span className="kbd">Esc</span>
        </div>
        <div className="max-h-[52vh] overflow-y-auto py-2">
          {filtered.length === 0 && <p className="text-center text-[13px] text-muted py-8">Aucun résultat pour « {q} »</p>}
          {Object.entries(groups).map(([gl, items]) => (
            <div key={gl} className="px-2 pb-1.5">
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-subtle px-2 py-1.5">{gl}</p>
              {items.map((it) => { idx++; const me = idx; const on = active === me; return (
                <button key={me} onMouseEnter={() => setActive(me)} onClick={it.action}
                  className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-[var(--r-sm)] text-left transition-colors ${on ? 'bg-primary-weak' : ''}`}>
                  {it.color ? <Avatar name={it.label} color={it.color} size={26} /> : <span className={`inline-flex items-center justify-center w-7 h-7 rounded-[var(--r-sm)] ${on ? 'text-on-tint' : 'text-muted'} bg-surface2`}><Icon name={it.icon} size={15} /></span>}
                  <span className="flex-1 min-w-0"><span className={`text-[13.5px] ${on ? 'text-on-tint font-medium' : 'text-fg'}`}>{it.label}</span>{it.sub && <span className="text-[12px] text-subtle ml-2">{it.sub}</span>}</span>
                  {on && <Icon name="corner-down-left" size={14} className="text-on-tint" />}
                </button>
              ); })}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-4 px-4 h-9 border-t border-border bg-surface2 text-[11px] text-subtle">
          <span className="flex items-center gap-1"><span className="kbd">↑</span><span className="kbd">↓</span> naviguer</span>
          <span className="flex items-center gap-1"><span className="kbd">↵</span> ouvrir</span>
        </div>
      </div>
    </div>
  );
}

/* ---- Notification center ---- */
const NOTIF_TONE = { success: 'success', danger: 'danger', warning: 'warning', info: 'info', neutral: 'neutral' };
function NotificationCenter({ open, onClose }) {
  const [tab, setTab] = useShState('all');
  const list = tab === 'unread' ? NOTIFICATIONS.filter((n) => n.unread) : NOTIFICATIONS;
  return (
    <Drawer open={open} onClose={onClose} title="Notifications" subtitle={`${NOTIFICATIONS.filter((n) => n.unread).length} non lues`} width={400}
      footer={<><Button variant="ghost" size="sm">Tout marquer comme lu</Button><Button variant="secondary" size="sm" onClick={onClose}>Fermer</Button></>}>
      <div className="mb-3"><Segmented options={[{ value: 'all', label: 'Toutes' }, { value: 'unread', label: 'Non lues' }]} value={tab} onChange={setTab} /></div>
      <div className="flex flex-col gap-1.5 -mx-1">
        {list.map((n) => (
          <div key={n.id} className={`flex items-start gap-3 p-2.5 rounded-[var(--r-md)] transition-colors hover:bg-surface2 ${n.unread ? '' : 'opacity-70'}`}>
            <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full flex-shrink-0 badge-${NOTIF_TONE[n.tone]}`} style={{ borderRadius: 99 }}><Icon name={n.icon} size={15} /></span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2"><p className="text-[13px] font-semibold text-fg">{n.title}</p>{n.unread && <span className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />}</div>
              <p className="text-[12.5px] text-muted mt-0.5 leading-snug">{n.body}</p>
              <p className="text-[11px] text-subtle mt-1">{n.time}</p>
            </div>
          </div>
        ))}
      </div>
    </Drawer>
  );
}

Object.assign(window, { Logo, Sidebar, MobileNav, Topbar, CommandPalette, NotificationCenter, NAV_GROUPS, ALL_NAV, routeTitle, fireCmd });
