/* ============================================================
   SCOLARIS — App root: routing, theme state, tweaks, command palette
   ============================================================ */
const { useState: useAppState, useEffect: useAppEffect } = React;

const TWEAK_DEFAULTS = {
  theme: 'light',
  accent: 'indigo',
  density: 'comfortable',
  radius: 'default',
  sidebar: 'grouped',
};

function applyDoc({ theme, accent, density, radius }) {
  const el = document.documentElement;
  el.dataset.theme = theme;
  el.dataset.accent = accent;
  el.dataset.density = density;
  el.dataset.radius = radius;
}

function ScolarisApp() {
  const t = useTweaks(TWEAK_DEFAULTS);
  const { values, setTweak } = t;
  const [route, setRoute] = useAppState('dashboard');
  const [mobileNav, setMobileNav] = useAppState(false);
  const [cmdOpen, setCmdOpen] = useAppState(false);
  const [notifOpen, setNotifOpen] = useAppState(false);

  // apply doc-level theme attributes
  useAppEffect(() => { applyDoc(values); }, [values.theme, values.accent, values.density, values.radius]);

  // ⌘K command palette
  useAppEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmdOpen((o) => !o); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const navigate = (r) => { setRoute(r); const body = document.querySelector('.app-scroll'); if (body) body.scrollTop = 0; };
  const sidebarStyle = values.sidebar === 'compact' ? 'compact' : values.sidebar === 'flat' ? 'flat' : 'grouped';

  // Global "Créer" — navigate to the owning screen, then fire the open-modal event.
  const CREATE_TARGET = { 'add-student': 'students', 'add-payment': 'finance', 'add-session': 'schedule', 'add-subject': 'subjects', 'add-teacher': 'teachers', 'add-room': 'rooms' };
  const handleCreate = (name) => {
    const target = CREATE_TARGET[name];
    if (target && target !== route) { navigate(target); setTimeout(() => fireCmd(name), 90); }
    else { fireCmd(name); }
  };

  const screen = (() => {
    switch (route) {
      case 'dashboard': return <Dashboard onNavigate={navigate} />;
      case 'students': return <StudentsScreen onNavigate={navigate} />;
      case 'student': return <StudentProfile onNavigate={navigate} />;
      case 'finance': return <FinanceScreen onNavigate={navigate} />;
      case 'schedule': return <ScheduleScreen />;
      case 'attendance': return <AttendanceScreen />;
      case 'subjects': return <SubjectsScreen onNavigate={navigate} />;
      case 'teachers': return <TeachersScreen />;
      case 'rooms': return <RoomsScreen />;
      case 'settings': return <SettingsScreen />;
      default: return <Dashboard onNavigate={navigate} />;
    }
  })();

  return (
    <div className="flex h-full overflow-hidden">
      <Sidebar route={route} onNavigate={navigate} style={sidebarStyle} />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar route={route} onMenu={() => setMobileNav(true)} onOpenCommand={() => setCmdOpen(true)} onOpenNotif={() => setNotifOpen(true)} onCreate={handleCreate}
          theme={values.theme} onToggleTheme={() => setTweak('theme', values.theme === 'dark' ? 'light' : 'dark')} />
        <main key={route} className="app-scroll flex-1 min-h-0">{screen}</main>
      </div>

      <MobileNav open={mobileNav} onClose={() => setMobileNav(false)} route={route} onNavigate={navigate} />
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} onNavigate={navigate} />
      <NotificationCenter open={notifOpen} onClose={() => setNotifOpen(false)} />

      {/* Tweaks panel */}
      <TweaksPanel title="Tweaks">
        <TweakSection label="Apparence">
          <TweakRadio label="Thème" value={values.theme} options={[{ value: 'light', label: 'Clair' }, { value: 'dark', label: 'Sombre' }]} onChange={(v) => setTweak('theme', v)} />
          <TweakColor label="Accent" value={values.accent}
            options={[{ value: 'indigo', swatch: '#4f46e5' }, { value: 'blue', swatch: '#2563eb' }, { value: 'violet', swatch: '#7c3aed' }, { value: 'emerald', swatch: '#059669' }, { value: 'rose', swatch: '#e11d48' }].map((o) => o.value)}
            onChange={(v) => setTweak('accent', v)} />
          <TweakSelect label="Couleur d'accent" value={values.accent} options={[{ value: 'indigo', label: 'Indigo' }, { value: 'blue', label: 'Bleu' }, { value: 'violet', label: 'Violet' }, { value: 'emerald', label: 'Émeraude' }, { value: 'rose', label: 'Rose' }]} onChange={(v) => setTweak('accent', v)} />
        </TweakSection>
        <TweakSection label="Disposition">
          <TweakRadio label="Densité" value={values.density} options={[{ value: 'comfortable', label: 'Confort' }, { value: 'compact', label: 'Compact' }]} onChange={(v) => setTweak('density', v)} />
          <TweakSelect label="Arrondis" value={values.radius} options={[{ value: 'sharp', label: 'Nets' }, { value: 'default', label: 'Par défaut' }, { value: 'round', label: 'Arrondis' }]} onChange={(v) => setTweak('radius', v)} />
          <TweakSelect label="Barre latérale" value={values.sidebar} options={[{ value: 'grouped', label: 'Groupée' }, { value: 'flat', label: 'Simple' }, { value: 'compact', label: 'Réduite (icônes)' }]} onChange={(v) => setTweak('sidebar', v)} />
        </TweakSection>
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<ScolarisApp />);
