/* Shared UI: Sidebar, PageHeader, StatusBadge, StatCard, DataTable, Modal, Tabs, Accordion, FormField */
const { useState } = React;

const NAV_ITEMS = [
  { id: 'tableau-du-jour', label: 'Tableau du jour', icon: 'calendar' },
  { id: 'eleves', label: 'Élèves', icon: 'users' },
  { id: 'finance', label: 'Finance', icon: 'dollar-sign' },
  { id: 'presence', label: 'Présence', icon: 'check-circle' },
  { id: 'matieres', label: 'Matières', icon: 'book-open' },
  { id: 'emploi-du-temps', label: 'Emploi du temps', icon: 'clock' },
  { id: 'enseignants-salles', label: 'Enseignants & Salles', icon: 'door-open' },
  { id: 'parametres', label: 'Paramètres', icon: 'settings' },
];

function Sidebar({ currentScreen, onScreenChange }) {
  return (
    <aside className="w-56 bg-sidebar border-r border-sidebar-border flex flex-col h-screen flex-shrink-0">
      <div className="px-6 py-6 border-b border-sidebar-border">
        <div className="space-y-1">
          <h1 className="text-lg font-semibold text-sidebar-foreground">Lycée Al-Farabi</h1>
          <p className="text-xs text-muted-foreground">Système de Gestion</p>
        </div>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = currentScreen === item.id || (item.id === 'eleves' && currentScreen === 'profil-eleve');
          return (
            <button
              key={item.id}
              onClick={() => onScreenChange(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors ${
                isActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
              }`}
            >
              <Icon name={item.icon} size={16} className="flex-shrink-0" />
              <span className="text-left">{item.label}</span>
            </button>
          );
        })}
      </nav>
      <div className="px-3 py-4 border-t border-sidebar-border">
        <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors">
          <Icon name="log-out" size={16} className="flex-shrink-0" />
          <span>Déconnexion</span>
        </button>
      </div>
    </aside>
  );
}

function PageHeader({ title, subtitle, action }) {
  return (
    <header className="border-b border-border bg-card px-8 py-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
          {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
        </div>
        {action && (
          <button
            onClick={action.onClick}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium whitespace-nowrap"
          >
            {action.icon && <Icon name={action.icon} size={16} />}
            {action.label}
          </button>
        )}
      </div>
    </header>
  );
}

const BADGE_STYLES = {
  red: 'bg-red-100 text-red-700',
  yellow: 'bg-yellow-100 text-yellow-700',
  green: 'bg-green-100 text-green-700',
  partial: 'bg-blue-100 text-blue-700',
  paid: 'bg-green-100 text-green-700',
  unpaid: 'bg-red-100 text-red-700',
};

function StatusBadge({ status, label }) {
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${BADGE_STYLES[status] || BADGE_STYLES.partial}`}>
      {label}
    </span>
  );
}

function StatCard({ label, value, trend, trendUp, details }) {
  return (
    <div className="bg-card rounded-lg border border-border p-6">
      <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold mb-2">{label}</p>
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <p className="text-3xl font-bold text-primary">{value}</p>
          <p className="text-xs text-muted-foreground mt-1">{details}</p>
        </div>
        <div className={`flex items-center gap-1 text-sm font-semibold ${trendUp ? 'text-green-600' : 'text-red-600'}`}>
          <Icon name="trending-up" size={16} style={trendUp ? null : { transform: 'rotate(180deg)' }} />
          {trend}
        </div>
      </div>
    </div>
  );
}

function DataTable({ columns, data, keyField }) {
  return (
    <div className="overflow-x-auto border border-border rounded-lg">
      <table className="w-full">
        <thead className="bg-muted border-b border-border">
          <tr>
            {columns.map((col) => (
              <th key={String(col.key)} className="px-4 py-3 text-left text-sm font-semibold text-foreground" style={{ width: col.width }}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={String(row[keyField])} className="border-b border-border hover:bg-muted/50 transition-colors">
              {columns.map((col) => (
                <td key={String(col.key)} className="px-4 py-3 text-sm text-foreground">
                  {col.render ? col.render(row[col.key], row) : String(row[col.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Modal({ isOpen, onClose, title, children, actions }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-card rounded-lg shadow-lg w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded transition-colors" aria-label="Close">
            <Icon name="x" size={20} className="text-muted-foreground" />
          </button>
        </div>
        <div className="p-6 space-y-6">{children}</div>
        {actions && <div className="px-6 pb-6 flex gap-3 justify-end">{actions}</div>}
      </div>
    </div>
  );
}

function Tabs({ tabs, defaultTab, onTabChange }) {
  const [activeTab, setActiveTab] = useState(defaultTab || (tabs[0] && tabs[0].id));
  const select = (id) => { setActiveTab(id); onTabChange && onTabChange(id); };
  return (
    <div>
      <div className="flex gap-1 border-b border-border bg-muted/50 p-1 rounded-t-lg">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => select(tab.id)}
            className={`px-4 py-2 text-sm font-medium rounded transition-colors ${
              activeTab === tab.id ? 'bg-card text-primary border-b-2 border-primary' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="bg-card p-6 rounded-b-lg border border-t-0 border-border">
        {(tabs.find((tab) => tab.id === activeTab) || {}).content}
      </div>
    </div>
  );
}

function Accordion({ items, defaultOpen }) {
  const [openId, setOpenId] = useState(defaultOpen || null);
  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div key={item.id} className="border border-border rounded-lg">
          <button
            onClick={() => setOpenId(openId === item.id ? null : item.id)}
            className="w-full px-4 py-3 flex items-center justify-between hover:bg-muted transition-colors"
          >
            <span className="font-medium text-foreground">{item.title}</span>
            <Icon name="chevron-down" size={20} className="text-muted-foreground transition-transform" style={openId === item.id ? { transform: 'rotate(180deg)' } : null} />
          </button>
          {openId === item.id && <div className="px-4 py-3 border-t border-border bg-muted/50">{item.content}</div>}
        </div>
      ))}
    </div>
  );
}

function FormField({ label, error, required, children }) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-foreground">
        {label}
        {required && <span className="text-status-red ml-1">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-status-red">{error}</p>}
    </div>
  );
}

/* Shared catalog: each subject owns its own groups (Maths -> M1/M2/M3 ...). */
const SUBJECT_CATALOG = [
  { name: 'Mathématiques', code: 'MAT', monthlyPrice: 15000, groups: ['M1', 'M2', 'M3'] },
  { name: 'Physique-Chimie', code: 'PHY', monthlyPrice: 18000, groups: ['P1', 'P2'] },
  { name: 'Français', code: 'FRA', monthlyPrice: 12000, groups: ['F1', 'F2'] },
  { name: 'Anglais', code: 'ANG', monthlyPrice: 10000, groups: ['A1'] },
];
const catalogSubject = (name) => SUBJECT_CATALOG.find((s) => s.name === name) || SUBJECT_CATALOG[0];

/* Repeatable subject -> group enroller. A student may join any number of
   groups, including several within the same subject. `value` is an array of
   { subject, group }. Adding the exact same (subject, group) twice is blocked. */
function GroupEnroller({ value, onChange }) {
  const [subject, setSubject] = useState(SUBJECT_CATALOG[0].name);
  const groups = catalogSubject(subject).groups;
  const [group, setGroup] = useState(groups[0]);

  const pickSubject = (name) => {
    setSubject(name);
    setGroup(catalogSubject(name).groups[0]);
  };
  const add = () => {
    if (!group) return;
    if (value.some((v) => v.subject === subject && v.group === group)) return;
    onChange([...value, { subject, group }]);
  };
  const remove = (i) => onChange(value.filter((_, idx) => idx !== i));

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <select value={subject} onChange={(e) => pickSubject(e.target.value)} className="flex-1 min-w-0 px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
          {SUBJECT_CATALOG.map((s) => (<option key={s.name}>{s.name}</option>))}
        </select>
        <select value={group} onChange={(e) => setGroup(e.target.value)} className="w-28 flex-shrink-0 px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
          {groups.map((g) => (<option key={g}>{g}</option>))}
        </select>
        <button type="button" onClick={add} className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-primary border border-primary/30 rounded-md hover:bg-primary/10 transition-colors">
          <Icon name="plus" size={14} /> Ajouter
        </button>
      </div>
      {value.length === 0 ? (
        <p className="text-xs text-muted-foreground">Aucun groupe sélectionné. Ajoutez un ou plusieurs groupes par matière.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {value.map((v, i) => (
            <span key={`${v.subject}-${v.group}-${i}`} className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
              <span className="font-semibold">{catalogSubject(v.subject).code}</span>
              <span className="text-foreground/80">·</span>
              {v.group}
              <button type="button" onClick={() => remove(i)} className="ml-0.5 p-0.5 rounded-full hover:bg-primary/20 transition-colors" aria-label="Retirer">
                <Icon name="x" size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

Object.assign(window, { Sidebar, PageHeader, StatusBadge, StatCard, DataTable, Modal, Tabs, Accordion, FormField, SUBJECT_CATALOG, catalogSubject, GroupEnroller });
