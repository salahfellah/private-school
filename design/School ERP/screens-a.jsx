/* Screens A: Tableau du jour, Profil élève, Finance, Présence */
const { useState: useStateA } = React;

const fmt = (n) => n.toLocaleString('fr-DZ');

/* ---------------- Tableau du jour ---------------- */
const TDJ_SLOTS = [
  { id: '1', time: '08:00 - 09:00', subject: 'Mathématiques', group: 'Terminale S1', room: 'Salle 102', teacher: 'M. Bouhali',
    alerts: [ { id: 'a1', name: 'Amina Seghir', status: 'red' }, { id: 'a2', name: 'Karim Abdi', status: 'red' }, { id: 'a3', name: 'Fatima Nouri', status: 'yellow' } ], hasAlerts: true },
  { id: '2', time: '09:15 - 10:15', subject: 'Français', group: 'Première L1', room: 'Salle 201', teacher: 'Mme Hamza', alerts: [], hasAlerts: false },
  { id: '3', time: '10:30 - 11:30', subject: 'Sciences Physiques', group: 'Terminale S2', room: 'Labo 1', teacher: 'M. Messaoud',
    alerts: [ { id: 'b1', name: 'Youssef Lebied', status: 'yellow' } ], hasAlerts: true },
];

function TableauDuJour() {
  return (
    <div className="flex flex-col h-full bg-background">
      <PageHeader title="Tableau du jour" action={{ label: 'Ajouter', icon: 'plus' }} />
      <div className="flex-1 overflow-auto px-8 py-6">
        <div className="space-y-6">
          {TDJ_SLOTS.map((slot) => (
            <div key={slot.id} className="bg-card rounded-lg border border-border overflow-hidden hover:shadow-md transition-shadow">
              <div className="bg-primary/5 px-6 py-4 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-6 flex-1">
                  <div className="min-w-fit"><p className="text-sm font-semibold text-foreground">{slot.time}</p></div>
                  <div className="flex-1 grid grid-cols-3 gap-6">
                    <div><p className="text-xs text-muted-foreground uppercase tracking-wide">Matière</p><p className="font-medium text-foreground">{slot.subject}</p></div>
                    <div><p className="text-xs text-muted-foreground uppercase tracking-wide">Groupe</p><p className="font-medium text-foreground">{slot.group}</p></div>
                    <div><p className="text-xs text-muted-foreground uppercase tracking-wide">Salle</p><p className="font-medium text-foreground">{slot.room}</p></div>
                  </div>
                </div>
                <div className="text-right">
                  {!slot.hasAlerts && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-medium">
                      <Icon name="check-circle" size={14} /> RAS
                    </span>
                  )}
                </div>
              </div>
              {slot.hasAlerts && (
                <div className="divide-y divide-border">
                  {slot.alerts.filter((a) => a.status === 'red').map((s) => (
                    <div key={s.id} className="px-6 py-3 flex items-center justify-between hover:bg-red-50 cursor-pointer transition-colors">
                      <div className="flex items-center gap-3">
                        <Icon name="alert-circle" size={16} className="text-red-600 flex-shrink-0" />
                        <div><p className="font-medium text-foreground">{s.name}</p><p className="text-xs text-muted-foreground">0 séance restante</p></div>
                      </div>
                      <StatusBadge status="red" label="À payer" />
                    </div>
                  ))}
                  {slot.alerts.filter((a) => a.status === 'yellow').map((s) => (
                    <div key={s.id} className="px-6 py-3 flex items-center justify-between hover:bg-yellow-50 cursor-pointer transition-colors">
                      <div className="flex items-center gap-3">
                        <Icon name="alert-triangle" size={16} className="text-yellow-600 flex-shrink-0" />
                        <div><p className="font-medium text-foreground">{s.name}</p><p className="text-xs text-muted-foreground">1 séance restante</p></div>
                      </div>
                      <StatusBadge status="yellow" label="1 séance" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Profil élève ---------------- */
const STUDENT = {
  firstName: 'Yassine', lastName: 'Belkadi', email: 'yassine.belkadi@school.edu', phone: '+213 5XX XXX XXX', totalPaid: '45 000 DA',
  enrolledGroups: [
    { id: 'g1', subject: 'Mathématiques', group: 'M1', monthlyPrice: 15000, seancesLeft: 0, status: 'red' },
    { id: 'g2', subject: 'Physique-Chimie', group: 'P2', monthlyPrice: 18000, seancesLeft: 1, status: 'yellow' },
    { id: 'g3', subject: 'Anglais', group: 'A1', monthlyPrice: 10000, seancesLeft: 4, status: 'green' },
  ],
  payments: [
    { id: 'p1', date: '01/12/2024', amount: 15000, status: 'OK' },
    { id: 'p2', date: '15/11/2024', amount: 10000, status: 'Partiel' },
    { id: 'p3', date: '01/11/2024', amount: 20000, status: 'OK' },
  ],
  attendance: [
    { id: 'a1', date: '15/12/2024', group: 'M1', subject: 'Mathématiques', present: true },
    { id: 'a2', date: '14/12/2024', group: 'A1', subject: 'Anglais', present: true },
    { id: 'a3', date: '13/12/2024', group: 'P2', subject: 'Physique-Chimie', present: false },
  ],
};

function ProfilEleve() {
  const [enrolled, setEnrolled] = useStateA(STUDENT.enrolledGroups);
  const [enrollOpen, setEnrollOpen] = useStateA(false);
  const [draft, setDraft] = useStateA([]);
  const openEnroll = () => { setDraft([]); setEnrollOpen(true); };
  const confirmEnroll = () => {
    const additions = draft
      .filter((d) => !enrolled.some((g) => g.subject === d.subject && g.group === d.group))
      .map((d, i) => ({ id: `new-${Date.now()}-${i}`, subject: d.subject, group: d.group, monthlyPrice: catalogSubject(d.subject).monthlyPrice, seancesLeft: 4, status: 'green' }));
    setEnrolled([...enrolled, ...additions]);
    setEnrollOpen(false);
  };
  return (
    <div className="flex flex-col h-full bg-background">
      <PageHeader title="Profil Élève" action={{ label: 'Ajouter', icon: 'plus' }} />
      <div className="flex-1 overflow-auto px-8 py-6">
        <div className="space-y-6">
          <div className="bg-card rounded-lg border border-border p-6">
            <div className="grid grid-cols-2 gap-8">
              <div>
                <h2 className="text-2xl font-semibold text-foreground">{STUDENT.firstName} {STUDENT.lastName}</h2>
                <p className="text-sm text-muted-foreground mt-1">{STUDENT.email}</p>
                <p className="text-sm text-muted-foreground">{STUDENT.phone}</p>
              </div>
              <div className="text-right space-y-2">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Total payé</p>
                <p className="text-3xl font-bold text-primary">{STUDENT.totalPaid}</p>
              </div>
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground">Groupes inscrits</h3>
              <button onClick={openEnroll} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-primary border border-primary/30 rounded-md hover:bg-primary/10 transition-colors">
                <Icon name="plus" size={14} /> Inscrire à un groupe
              </button>
            </div>
            <div className="space-y-3">
              {enrolled.map((g) => (
                <div key={g.id} className="bg-card rounded-lg border border-border p-4 flex items-center justify-between hover:shadow-md transition-shadow cursor-pointer">
                  <div className="flex-1"><p className="font-medium text-foreground">{g.subject}</p><p className="text-sm text-muted-foreground">Groupe {g.group}</p></div>
                  <div className="flex items-center gap-4">
                    <div className="text-right"><p className="text-xs text-muted-foreground">Tarif mensuel</p><p className="font-semibold text-foreground">{fmt(g.monthlyPrice)} DA</p></div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={g.status} label={g.status === 'red' ? 'Payant' : g.status === 'yellow' ? `${g.seancesLeft} séance` : `${g.seancesLeft} séances`} />
                      <Icon name="arrow-right" size={16} className="text-muted-foreground" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Icon name="history" size={20} className="text-primary" />
              <h3 className="text-lg font-semibold text-foreground">Historique des paiements</h3>
            </div>
            <div className="bg-card rounded-lg border border-border overflow-hidden">
              <table className="w-full">
                <thead><tr className="border-b border-border bg-muted/50">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Montant</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Statut</th>
                </tr></thead>
                <tbody>{STUDENT.payments.map((p) => (
                  <tr key={p.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-3 text-sm text-foreground">{p.date}</td>
                    <td className="px-6 py-3 text-sm font-medium text-foreground">{fmt(p.amount)} DA</td>
                    <td className="px-6 py-3 text-sm"><StatusBadge status={p.status === 'OK' ? 'green' : 'partial'} label={p.status} /></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-4">Historique de présence</h3>
            <div className="bg-card rounded-lg border border-border overflow-hidden">
              <table className="w-full">
                <thead><tr className="border-b border-border bg-muted/50">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Matière</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Groupe</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Présence</th>
                </tr></thead>
                <tbody>{STUDENT.attendance.map((r) => (
                  <tr key={r.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-3 text-sm text-foreground">{r.date}</td>
                    <td className="px-6 py-3 text-sm text-foreground">{r.subject}</td>
                    <td className="px-6 py-3 text-sm text-muted-foreground">{r.group}</td>
                    <td className="px-6 py-3 text-sm">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${r.present ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{r.present ? 'Présent' : 'Absent'}</span>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      <Modal isOpen={enrollOpen} onClose={() => setEnrollOpen(false)} title={`Inscrire ${STUDENT.firstName} ${STUDENT.lastName} à un groupe`}
        actions={<div className="flex gap-3">
          <button onClick={() => setEnrollOpen(false)} className="px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors">Annuler</button>
          <button onClick={confirmEnroll} disabled={draft.length === 0} className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed">Inscrire</button>
        </div>}>
        <FormField label="Groupes à ajouter" required>
          <GroupEnroller value={draft} onChange={setDraft} />
        </FormField>
      </Modal>
    </div>
  );
}

/* ---------------- Finance ---------------- */
const MONTH_DATA = [
  { month: 'Jun', collected: 185000, earned: 250000 },
  { month: 'Jul', collected: 220000, earned: 280000 },
  { month: 'Aug', collected: 195000, earned: 260000 },
  { month: 'Sep', collected: 245000, earned: 310000 },
  { month: 'Oct', collected: 275000, earned: 340000 },
  { month: 'Nov', collected: 305000, earned: 380000 },
];
const SUBJECT_REVENUE = [
  { subject: 'Mathématiques', revenue: 450000 },
  { subject: 'Français', revenue: 320000 },
  { subject: 'Anglais', revenue: 285000 },
  { subject: 'Sciences', revenue: 310000 },
];
const FIN_TEACHERS = [
  { id: 1, name: 'M. Bouhali', subject: 'Mathématiques', students: 18, salary: 285000 },
  { id: 2, name: 'Mme Hamza', subject: 'Français', students: 15, salary: 210000 },
  { id: 3, name: 'M. Messaoud', subject: 'Sciences', students: 16, salary: 224000 },
  { id: 4, name: 'Mme Zaki', subject: 'Anglais', students: 14, salary: 196000 },
];
const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

function LineTrendChart({ data }) {
  const W = 720, H = 260, pad = { l: 56, r: 16, t: 16, b: 28 };
  const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
  const max = 400000;
  const x = (i) => pad.l + (iw * i) / (data.length - 1);
  const y = (v) => pad.t + ih - (ih * v) / max;
  const line = (key) => data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(d[key])}`).join(' ');
  const ticks = [0, 100000, 200000, 300000, 400000];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 280 }}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--color-border)" strokeDasharray="3 3" />
          <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--color-muted-foreground)">{t / 1000}k</text>
        </g>
      ))}
      {data.map((d, i) => (<text key={d.month} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--color-muted-foreground)">{d.month}</text>))}
      <path d={line('earned')} fill="none" stroke="var(--color-chart-3, oklch(0.55 0.16 142))" strokeWidth="2.5" />
      <path d={line('collected')} fill="none" stroke="var(--color-chart-1, oklch(0.3 0.11 264))" strokeWidth="2.5" />
      <g fontSize="12" fill="var(--color-foreground)">
        <circle cx={pad.l + 8} cy={pad.t + 2} r="4" fill="var(--color-chart-1, oklch(0.3 0.11 264))" /><text x={pad.l + 18} y={pad.t + 6}>Encaissé</text>
        <circle cx={pad.l + 96} cy={pad.t + 2} r="4" fill="var(--color-chart-3, oklch(0.55 0.16 142))" /><text x={pad.l + 106} y={pad.t + 6}>Généré</text>
      </g>
    </svg>
  );
}

function RevenueBarChart({ data }) {
  const W = 720, H = 260, pad = { l: 150, r: 24, t: 12, b: 28 };
  const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
  const max = 500000;
  const bandH = ih / data.length;
  const x = (v) => (iw * v) / max;
  const ticks = [0, 100000, 200000, 300000, 400000, 500000];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 280 }}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l + x(t)} x2={pad.l + x(t)} y1={pad.t} y2={pad.t + ih} stroke="var(--color-border)" strokeDasharray="3 3" />
          <text x={pad.l + x(t)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--color-muted-foreground)">{t / 1000}k</text>
        </g>
      ))}
      {data.map((d, i) => {
        const cy = pad.t + bandH * i + bandH / 2;
        return (
          <g key={d.subject}>
            <text x={pad.l - 12} y={cy + 4} textAnchor="end" fontSize="12" fill="var(--color-foreground)">{d.subject}</text>
            <rect x={pad.l} y={cy - 12} width={x(d.revenue)} height="24" fill="var(--color-primary)" rx="2" />
          </g>
        );
      })}
    </svg>
  );
}

function Finance() {
  const [currentMonth, setCurrentMonth] = useStateA(10);
  return (
    <div className="flex flex-col h-full bg-background">
      <PageHeader title="Finance" action={{ label: 'Ajouter', icon: 'plus' }} />
      <div className="flex-1 overflow-auto px-8 py-6">
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-card rounded-lg border border-border p-4">
            <button onClick={() => setCurrentMonth(Math.max(0, currentMonth - 1))} disabled={currentMonth === 0} className="p-2 hover:bg-muted rounded-md disabled:opacity-50 disabled:cursor-not-allowed">
              <Icon name="chevron-left" size={16} />
            </button>
            <h2 className="text-lg font-semibold text-foreground min-w-40 text-center">{MONTHS[currentMonth]} 2024</h2>
            <button onClick={() => setCurrentMonth(Math.min(11, currentMonth + 1))} disabled={currentMonth === 11} className="p-2 hover:bg-muted rounded-md disabled:opacity-50 disabled:cursor-not-allowed">
              <Icon name="chevron-right" size={16} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <StatCard label="Encaissé" value="305 000 DA" trend="+12%" trendUp={true} details="Mois en cours" />
            <StatCard label="Généré" value="380 000 DA" trend="+8%" trendUp={true} details="Factures émises" />
          </div>
          <div className="bg-card rounded-lg border border-border p-6">
            <h3 className="text-base font-semibold text-foreground mb-4">Évolution 6 mois</h3>
            <LineTrendChart data={MONTH_DATA} />
          </div>
          <div className="bg-card rounded-lg border border-border p-6">
            <h3 className="text-base font-semibold text-foreground mb-4">Chiffre d'affaires par matière</h3>
            <RevenueBarChart data={SUBJECT_REVENUE} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground mb-4">Salaires des enseignants</h3>
            <div className="bg-card rounded-lg border border-border overflow-hidden">
              <table className="w-full">
                <thead><tr className="border-b border-border bg-muted/50">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Enseignant</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Matière</th>
                  <th className="px-6 py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wide">Étudiants</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wide">Salaire</th>
                </tr></thead>
                <tbody>{FIN_TEACHERS.map((t) => (
                  <tr key={t.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-3 text-sm font-medium text-foreground">{t.name}</td>
                    <td className="px-6 py-3 text-sm text-muted-foreground">{t.subject}</td>
                    <td className="px-6 py-3 text-sm text-center text-foreground">{t.students}</td>
                    <td className="px-6 py-3 text-sm font-semibold text-primary text-right">{fmt(t.salary)} DA</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Présence ---------------- */
const PRES_SUBJECTS = [
  { name: 'Mathématiques', groups: ['M1', 'M2', 'M3'] },
  { name: 'Physique-Chimie', groups: ['P1', 'P2'] },
  { name: 'Français', groups: ['F1', 'F2'] },
  { name: 'Anglais', groups: ['A1'] },
];
const PRES_ROSTERS = {
  M1: [ { id: '1', name: 'Yassine Belkadi' }, { id: '2', name: 'Sofiane Mansouri' }, { id: '3', name: 'Lina Haddad' }, { id: '4', name: 'Rania Toumi' } ],
  M2: [ { id: '5', name: 'Amira Cherif' }, { id: '6', name: 'Walid Bouzid' } ],
  P2: [ { id: '1', name: 'Yassine Belkadi' }, { id: '7', name: 'Nadia Salhi' } ],
};

function Presence() {
  const [subject, setSubject] = useStateA('Mathématiques');
  const [group, setGroup] = useStateA('M1');
  const [date, setDate] = useStateA('2024-01-15');
  const [supplementary, setSupplementary] = useStateA(false);
  const [status, setStatus] = useStateA({});
  const groupsForSubject = (PRES_SUBJECTS.find((s) => s.name === subject) || {}).groups || [];
  const roster = PRES_ROSTERS[group] || [];
  const presentCount = roster.filter((s) => status[s.id] !== false).length;
  const setSubjectAndResetGroup = (name) => {
    setSubject(name);
    setGroup(((PRES_SUBJECTS.find((s) => s.name === name) || {}).groups || [''])[0]);
    setStatus({});
  };
  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Présence" subtitle="Marquer la présence groupe par groupe" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="bg-card rounded-lg p-4 border border-border grid grid-cols-3 gap-4">
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">Matière</label>
            <select value={subject} onChange={(e) => setSubjectAndResetGroup(e.target.value)} className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
              {PRES_SUBJECTS.map((s) => (<option key={s.name}>{s.name}</option>))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">Groupe</label>
            <select value={group} onChange={(e) => { setGroup(e.target.value); setStatus({}); }} className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
              {groupsForSubject.map((g) => (<option key={g}>{g}</option>))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 flex items-center gap-1.5"><Icon name="calendar" size={15} className="text-primary" /> Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
          <input type="checkbox" checked={supplementary} onChange={(e) => setSupplementary(e.target.checked)} className="rounded border-border" />
          <Icon name="sparkles" size={15} className="text-primary" />
          Séance supplémentaire (hors emploi du temps — non décomptée des séances payées)
        </label>
        <div className="bg-card rounded-lg border border-border overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-muted/40">
            <div>
              <p className="font-semibold text-foreground">Groupe {group} — {subject}</p>
              <p className="text-sm text-muted-foreground">{roster.length} élève{roster.length > 1 ? 's' : ''} · {presentCount} présent{presentCount > 1 ? 's' : ''}</p>
            </div>
            <button className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded hover:opacity-90 transition-opacity">Enregistrer</button>
          </div>
          {roster.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-muted-foreground">Aucun élève inscrit dans ce groupe.</div>
          ) : (
            <ul className="divide-y divide-border">
              {roster.map((s) => {
                const present = status[s.id] !== false;
                return (
                  <li key={s.id} className="flex items-center justify-between px-5 py-3">
                    <span className="text-sm font-medium text-foreground">{s.name}</span>
                    <div className="flex gap-2">
                      <button onClick={() => setStatus((p) => ({ ...p, [s.id]: true }))} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${present ? 'bg-green-100 text-green-700' : 'bg-muted text-muted-foreground hover:bg-muted/70'}`}>
                        <Icon name="check" size={14} /> Présent
                      </button>
                      <button onClick={() => setStatus((p) => ({ ...p, [s.id]: false }))} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${!present ? 'bg-red-100 text-red-700' : 'bg-muted text-muted-foreground hover:bg-muted/70'}`}>
                        <Icon name="x" size={14} /> Absent
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { TableauDuJour, ProfilEleve, Finance, Presence });
