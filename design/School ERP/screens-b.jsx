/* Screens B: Élèves, Matières, Emploi du temps, Enseignants & Salles, Paramètres */
const { useState: useStateB } = React;
const fmtB = (n) => n.toLocaleString('fr-DZ');
const fieldCls = 'w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary';

/* ---------------- Élèves ---------------- */
const ELEVES_DATA = [
  { id: '1', firstName: 'Karim', lastName: 'Benali', matricule: 'K001', email: 'karim.benali@school.dz', phone: '0661234567', groups: '3AS1, 3AS2', paymentStatus: 'ok' },
  { id: '2', firstName: 'Fatima', lastName: 'Saïdi', matricule: 'K002', email: 'fatima.saidi@school.dz', phone: '0661234568', groups: '3AS1', paymentStatus: 'partial' },
  { id: '3', firstName: 'Mohammed', lastName: 'Hadj', matricule: 'K003', email: 'mohammed.hadj@school.dz', phone: '0661234569', groups: '3AS2, Anglais', paymentStatus: 'unpaid' },
  { id: '4', firstName: 'Amira', lastName: 'Bouhali', matricule: 'K004', email: 'amira.bouhali@school.dz', phone: '0661234570', groups: '3AS1', paymentStatus: 'ok' },
  { id: '5', firstName: 'Samir', lastName: 'Djamel', matricule: 'K005', email: 'samir.djamel@school.dz', phone: '0661234571', groups: '2AS', paymentStatus: 'partial' },
];

function Eleves() {
  const [searchQuery, setSearchQuery] = useStateB('');
  const [isModalOpen, setIsModalOpen] = useStateB(false);
  const [filterGroup, setFilterGroup] = useStateB('all');
  const [enroll, setEnroll] = useStateB([]);
  const closeModal = () => { setIsModalOpen(false); setEnroll([]); };
  const filtered = ELEVES_DATA.filter((s) => {
    const q = searchQuery.toLowerCase();
    return s.firstName.toLowerCase().includes(q) || s.lastName.toLowerCase().includes(q) || s.matricule.toLowerCase().includes(q);
  });
  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Élèves" subtitle="Gestion de la liste des élèves" action={{ label: 'Ajouter un élève', onClick: () => setIsModalOpen(true) }} />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <span className="absolute left-3 top-3 text-muted-foreground"><Icon name="search" size={18} /></span>
            <input type="text" placeholder="Chercher par nom, prénom ou matricule..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>
          <select value={filterGroup} onChange={(e) => setFilterGroup(e.target.value)} className="px-4 py-2 border border-border rounded-lg bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
            <option value="all">Tous les groupes</option><option value="3as1">3AS1</option><option value="3as2">3AS2</option><option value="2as">2AS</option>
          </select>
        </div>
        <DataTable
          columns={[
            { key: 'matricule', label: 'Matricule', width: '12%' },
            { key: 'firstName', label: 'Prénom', render: (v, row) => `${v} ${row.lastName}`, width: '20%' },
            { key: 'email', label: 'Email', width: '25%' },
            { key: 'phone', label: 'Téléphone', width: '15%' },
            { key: 'groups', label: 'Groupes', width: '15%' },
            { key: 'paymentStatus', label: 'Paiement', width: '13%', render: (v) => (
              <StatusBadge status={v === 'ok' ? 'paid' : v === 'partial' ? 'partial' : 'unpaid'} label={v === 'ok' ? 'Payé' : v === 'partial' ? 'Partiel' : 'Non payé'} />
            ) },
            { key: 'id', label: 'Actions', width: '8%', render: () => (
              <div className="flex gap-2">
                <button className="p-1.5 text-muted-foreground hover:text-primary transition-colors rounded hover:bg-muted"><Icon name="edit" size={16} /></button>
                <button className="p-1.5 text-muted-foreground hover:text-status-red transition-colors rounded hover:bg-muted"><Icon name="trash" size={16} /></button>
              </div>
            ) },
          ]}
          data={filtered}
          keyField="id"
        />
      </div>
      <Modal isOpen={isModalOpen} onClose={closeModal} title="Ajouter un élève"
        actions={<div className="flex gap-3">
          <button onClick={closeModal} className="px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors">Annuler</button>
          <button onClick={closeModal} className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded hover:opacity-90 transition-opacity">Créer</button>
        </div>}>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Prénom" required><input type="text" placeholder="Ex: Karim" className={fieldCls} /></FormField>
          <FormField label="Nom" required><input type="text" placeholder="Ex: Benali" className={fieldCls} /></FormField>
        </div>
        <FormField label="Email" required><input type="email" placeholder="ex@school.dz" className={fieldCls} /></FormField>
        <FormField label="Téléphone"><input type="tel" placeholder="0661234567" className={fieldCls} /></FormField>
        <FormField label="Inscriptions aux groupes" required>
          <GroupEnroller value={enroll} onChange={setEnroll} />
        </FormField>
      </Modal>
    </div>
  );
}

/* ---------------- Matières ---------------- */
const MAT_SUBJECTS = [
  { id: '1', name: 'Mathématiques', code: 'MAT', monthlyPrice: 15000, teacher: 'Dr. Siad Mohammed', level: 'Tous les niveaux', groups: [ { id: 'm1', name: 'M1', sessionsPerWeek: 2, students: 12 }, { id: 'm2', name: 'M2', sessionsPerWeek: 2, students: 15 }, { id: 'm3', name: 'M3', sessionsPerWeek: 3, students: 10 } ] },
  { id: '2', name: 'Physique-Chimie', code: 'PHY', monthlyPrice: 18000, teacher: 'Pr. Fatima Saïdi', level: '2ème et 3ème AS', groups: [ { id: 'p1', name: 'P1', sessionsPerWeek: 2, students: 14 }, { id: 'p2', name: 'P2', sessionsPerWeek: 2, students: 11 } ] },
  { id: '3', name: 'Français', code: 'FRA', monthlyPrice: 12000, teacher: 'Pr. Aïcha Benhamza', level: '2ème et 3ème AS', groups: [ { id: 'f1', name: 'F1', sessionsPerWeek: 2, students: 16 }, { id: 'f2', name: 'F2', sessionsPerWeek: 1, students: 13 } ] },
  { id: '4', name: 'Anglais', code: 'ANG', monthlyPrice: 10000, teacher: 'Mr. Karim Djamel', level: 'Tous les niveaux', groups: [ { id: 'a1', name: 'A1', sessionsPerWeek: 1, students: 20 } ] },
];

function Matieres() {
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useStateB(false);
  const [groupModalSubject, setGroupModalSubject] = useStateB(null);
  const [openId, setOpenId] = useStateB('1');
  const totalGroups = MAT_SUBJECTS.reduce((s, x) => s + x.groups.length, 0);
  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Matières" subtitle="Chaque matière a ses propres groupes (ex: Maths → M1, M2, M3)" action={{ label: 'Ajouter une matière', onClick: () => setIsSubjectModalOpen(true) }} />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-card rounded-lg p-4 border border-border"><div className="text-2xl font-bold text-foreground">{MAT_SUBJECTS.length}</div><p className="text-sm text-muted-foreground">Matières au total</p></div>
          <div className="bg-card rounded-lg p-4 border border-border"><div className="text-2xl font-bold text-foreground">{totalGroups}</div><p className="text-sm text-muted-foreground">Groupes au total</p></div>
          <div className="bg-card rounded-lg p-4 border border-border"><div className="text-2xl font-bold text-foreground">{new Set(MAT_SUBJECTS.map((s) => s.teacher)).size}</div><p className="text-sm text-muted-foreground">Enseignants</p></div>
          <div className="bg-card rounded-lg p-4 border border-border"><div className="text-2xl font-bold text-primary">{MAT_SUBJECTS.reduce((s, x) => s + x.groups.reduce((g, y) => g + y.students, 0), 0)}</div><p className="text-sm text-muted-foreground">Élèves inscrits</p></div>
        </div>
        <div className="space-y-3">
          {MAT_SUBJECTS.map((subject) => {
            const isOpen = openId === subject.id;
            return (
              <div key={subject.id} className="bg-card border border-border rounded-lg overflow-hidden">
                <button onClick={() => setOpenId(isOpen ? null : subject.id)} className="w-full px-5 py-4 flex items-center justify-between hover:bg-muted/50 transition-colors text-left">
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center justify-center min-w-12 px-2 py-1 rounded-md bg-primary/10 text-primary text-xs font-bold">{subject.code}</span>
                    <div><p className="font-semibold text-foreground">{subject.name}</p><p className="text-sm text-muted-foreground">{subject.teacher}</p></div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right"><p className="text-xs text-muted-foreground">Tarif mensuel</p><p className="font-semibold text-foreground">{fmtB(subject.monthlyPrice)} DA</p></div>
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-muted text-xs font-medium text-muted-foreground">{subject.groups.length} groupe{subject.groups.length > 1 ? 's' : ''}</span>
                    <Icon name="chevron-down" size={20} className="text-muted-foreground transition-transform" style={isOpen ? { transform: 'rotate(180deg)' } : null} />
                  </div>
                </button>
                {isOpen && (
                  <div className="px-5 py-4 border-t border-border bg-muted/30">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm font-medium text-foreground">Groupes de {subject.name}</p>
                      <button onClick={() => setGroupModalSubject(subject)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary border border-primary/30 rounded-md hover:bg-primary/10 transition-colors"><Icon name="plus" size={14} /> Ajouter un groupe</button>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {subject.groups.map((group) => (
                        <div key={group.id} className="bg-card border border-border rounded-lg p-3 flex flex-col gap-2">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-foreground">{group.name}</span>
                            <div className="flex gap-1">
                              <button className="p-1 text-muted-foreground hover:text-primary transition-colors rounded hover:bg-muted"><Icon name="edit" size={14} /></button>
                              <button className="p-1 text-muted-foreground hover:text-status-red transition-colors rounded hover:bg-muted"><Icon name="trash" size={14} /></button>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1"><Icon name="users" size={13} /> {group.students} élèves</span>
                            <span>{group.sessionsPerWeek} séances/sem.</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <Modal isOpen={isSubjectModalOpen} onClose={() => setIsSubjectModalOpen(false)} title="Ajouter une matière"
        actions={<div className="flex gap-3">
          <button onClick={() => setIsSubjectModalOpen(false)} className="px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors">Annuler</button>
          <button onClick={() => setIsSubjectModalOpen(false)} className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded hover:opacity-90 transition-opacity">Créer</button>
        </div>}>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Code" required><input type="text" placeholder="Ex: MAT" className={fieldCls} /></FormField>
          <FormField label="Nom" required><input type="text" placeholder="Ex: Mathématiques" className={fieldCls} /></FormField>
        </div>
        <FormField label="Enseignant" required>
          <select className={fieldCls}><option>Sélectionner un enseignant...</option><option>Dr. Siad Mohammed</option><option>Pr. Aïcha Benhamza</option><option>Mr. Karim Djamel</option><option>Pr. Fatima Saïdi</option></select>
        </FormField>
        <FormField label="Tarif mensuel (DA)" required><input type="number" placeholder="Ex: 15000" className={fieldCls} /></FormField>
        <FormField label="Groupes initiaux">
          <input type="text" placeholder="Ex: M1, M2, M3" className={fieldCls} />
          <p className="text-xs text-muted-foreground mt-1">Propres à cette matière. Vous pourrez en ajouter d'autres ensuite.</p>
        </FormField>
      </Modal>
      <Modal isOpen={groupModalSubject !== null} onClose={() => setGroupModalSubject(null)} title={groupModalSubject ? `Ajouter un groupe — ${groupModalSubject.name}` : 'Ajouter un groupe'}
        actions={<div className="flex gap-3">
          <button onClick={() => setGroupModalSubject(null)} className="px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors">Annuler</button>
          <button onClick={() => setGroupModalSubject(null)} className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded hover:opacity-90 transition-opacity">Créer</button>
        </div>}>
        <div className="bg-muted rounded p-3 text-sm text-muted-foreground mb-2">
          Ce groupe appartient à <span className="font-medium text-foreground">{groupModalSubject && groupModalSubject.name}</span>. Ses élèves sont indépendants des groupes des autres matières.
        </div>
        <FormField label="Nom du groupe" required><input type="text" placeholder="Ex: M4" className={fieldCls} /></FormField>
        <FormField label="Séances par semaine" required><input type="number" placeholder="Ex: 2" className={fieldCls} /></FormField>
      </Modal>
    </div>
  );
}

/* ---------------- Emploi du temps ---------------- */
const EDT_DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const EDT_TIMES = ['08:00-09:30', '09:45-11:15', '13:30-15:00', '15:15-16:45'];
const EDT_SEED_SLOTS = [
  { id: '1', day: 'Lundi', time: '08:00-09:30', subject: 'Mathématiques', group: 'M1', room: 'A101', teacher: 'Dr. Siad Mohammed', type: 'regular' },
  { id: '2', day: 'Lundi', time: '08:00-09:30', subject: 'Physique-Chimie', group: 'P1', room: 'Lab-A', teacher: 'Pr. Fatima Saïdi', type: 'regular' },
  { id: '3', day: 'Lundi', time: '09:45-11:15', subject: 'Français', group: 'F1', room: 'A102', teacher: 'Pr. Aïcha Benhamza', type: 'regular' },
  { id: '4', day: 'Lundi', time: '13:30-15:00', subject: 'Anglais', group: 'A1', room: 'A103', teacher: 'Mr. Karim Djamel', type: 'regular' },
  { id: '5', day: 'Mardi', time: '08:00-09:30', subject: 'Mathématiques', group: 'M2', room: 'A101', teacher: 'Dr. Siad Mohammed', type: 'regular' },
  { id: '6', day: 'Mardi', time: '09:45-11:15', subject: 'Physique-Chimie', group: 'P2', room: 'Lab-A', teacher: 'Pr. Fatima Saïdi', type: 'regular' },
  { id: '7', day: 'Mardi', time: '13:30-15:00', subject: 'Français', group: 'F2', room: 'A102', teacher: 'Pr. Aïcha Benhamza', type: 'regular' },
  { id: '8', day: 'Mercredi', time: '08:00-09:30', subject: 'Mathématiques', group: 'M1', room: 'A101', teacher: 'Dr. Siad Mohammed', type: 'regular' },
  { id: '9', day: 'Mercredi', time: '09:45-11:15', subject: 'Anglais', group: 'A1', room: 'A103', teacher: 'Mr. Karim Djamel', type: 'regular' },
  { id: '10', day: 'Jeudi', time: '08:00-09:30', subject: 'Mathématiques', group: 'M3', room: 'A104', teacher: 'Dr. Siad Mohammed', type: 'regular' },
  { id: '11', day: 'Jeudi', time: '13:30-15:00', subject: 'Physique-Chimie', group: 'P1', room: 'Lab-A', teacher: 'Pr. Fatima Saïdi', type: 'regular' },
  { id: '12', day: 'Samedi', time: '09:45-11:15', subject: 'Français', group: 'F1', room: 'A102', teacher: 'Pr. Aïcha Benhamza', type: 'regular' },
  { id: '13', day: 'Mercredi', time: '15:15-16:45', subject: 'Mathématiques', group: 'M1', room: 'A101', teacher: 'Dr. Siad Mohammed', type: 'supplementary', date: '2025-01-15', reason: 'Rattrapage chapitre 4' },
  { id: '14', day: 'Samedi', time: '13:30-15:00', subject: 'Physique-Chimie', group: 'P2', room: 'Lab-B', teacher: 'Pr. Fatima Saïdi', type: 'supplementary', date: '2025-01-18', reason: 'Révision examen' },
];
const EDT_GROUPS = ['M1', 'M2', 'M3', 'P1', 'P2', 'F1', 'F2', 'A1'];
const EDT_TEACHERS = ['Dr. Siad Mohammed', 'Pr. Fatima Saïdi', 'Pr. Aïcha Benhamza', 'Mr. Karim Djamel'];
const EDT_SUBJECTS = ['Mathématiques', 'Physique-Chimie', 'Français', 'Anglais'];
const EDT_STUDENTS = {
  yassine: { label: 'Yassine Belkadi', groups: ['M1', 'P2', 'A1'] },
  amira: { label: 'Amira Cherif', groups: ['M2', 'F1'] },
  sofiane: { label: 'Sofiane Mansouri', groups: ['P1', 'M1', 'F2'] },
};
const EDT_VIEWS = [
  { id: 'all', label: 'Tout' }, { id: 'group', label: 'Par groupe' }, { id: 'teacher', label: 'Par enseignant' },
  { id: 'subject', label: 'Par matière' }, { id: 'student', label: 'Par étudiant' },
];
const EDT_TYPE_FILTERS = [
  { id: 'all', label: 'Toutes' }, { id: 'regular', label: 'Régulières' }, { id: 'supplementary', label: 'Supplémentaires' },
];
const groupsForSubject = (name) => (catalogSubject(name).groups);

/* Add / Edit slot modal — handles both regular and supplementary sessions. */
function SlotModal({ open, initial, onClose, onSave, onDelete }) {
  const editing = !!(initial && initial.id);
  const blank = { subject: EDT_SUBJECTS[0], group: groupsForSubject(EDT_SUBJECTS[0])[0], day: EDT_DAYS[0], time: EDT_TIMES[0], room: '', teacher: EDT_TEACHERS[0], type: 'regular', date: '', reason: '' };
  const [form, setForm] = useStateB(blank);
  const lastKey = useStateB(null);
  // Reset the form whenever the modal opens with a different target.
  const key = open ? (initial && initial.id ? `edit-${initial.id}` : `new-${initial ? initial.day + initial.time : ''}`) : null;
  if (open && lastKey[0] !== key) {
    lastKey[1](key);
    setForm({ ...blank, ...(initial || {}) });
  }
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setSubject = (name) => set({ subject: name, group: groupsForSubject(name)[0] });
  const isSupp = form.type === 'supplementary';
  const valid = form.subject && form.group && form.day && form.time && form.room && form.teacher && (!isSupp || form.date);

  return (
    <Modal isOpen={open} onClose={onClose} title={editing ? 'Modifier le créneau' : 'Ajouter un créneau'}
      actions={<div className="flex gap-3 w-full">
        {editing && (
          <button onClick={() => onDelete(initial.id)} className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-status-red border border-status-red rounded hover:bg-status-red/10 transition-colors mr-auto">
            <Icon name="trash" size={16} /> Supprimer
          </button>
        )}
        <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors">Annuler</button>
        <button onClick={() => valid && onSave(form)} disabled={!valid} className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed">{editing ? 'Enregistrer' : 'Ajouter'}</button>
      </div>}>
      <FormField label="Type de séance" required>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => set({ type: 'regular' })} className={`flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium border transition-colors ${!isSupp ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground border-border hover:bg-muted'}`}>
            <Icon name="calendar" size={15} /> Régulière
          </button>
          <button type="button" onClick={() => set({ type: 'supplementary' })} className={`flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium border transition-colors ${isSupp ? 'border-status-yellow text-status-yellow bg-status-yellow/10' : 'bg-card text-foreground border-border hover:bg-muted'}`}>
            <Icon name="sparkles" size={15} /> Supplémentaire
          </button>
        </div>
      </FormField>
      {isSupp && (
        <div className="flex items-start gap-2 bg-status-yellow/10 border border-status-yellow/40 rounded-md p-3 text-sm text-foreground">
          <Icon name="sparkles" size={16} className="text-status-yellow flex-shrink-0 mt-0.5" />
          <span>Séance hors emploi du temps habituel (rattrapage, révision…). <span className="text-muted-foreground">Non décomptée des séances payées.</span></span>
        </div>
      )}
      <FormField label="Matière" required><select value={form.subject} onChange={(e) => setSubject(e.target.value)} className={fieldCls}>{EDT_SUBJECTS.map((s) => (<option key={s}>{s}</option>))}</select></FormField>
      <FormField label="Groupe (de cette matière)" required><select value={form.group} onChange={(e) => set({ group: e.target.value })} className={fieldCls}>{groupsForSubject(form.subject).map((g) => (<option key={g}>{g}</option>))}</select></FormField>
      {isSupp && (
        <FormField label="Date" required>
          <input type="date" value={form.date} onChange={(e) => set({ date: e.target.value })} className={fieldCls} />
        </FormField>
      )}
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Jour" required><select value={form.day} onChange={(e) => set({ day: e.target.value })} className={fieldCls}>{EDT_DAYS.map((d) => (<option key={d}>{d}</option>))}</select></FormField>
        <FormField label="Heure" required><select value={form.time} onChange={(e) => set({ time: e.target.value })} className={fieldCls}>{EDT_TIMES.map((t) => (<option key={t}>{t}</option>))}</select></FormField>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Salle" required><input type="text" value={form.room} onChange={(e) => set({ room: e.target.value })} placeholder="Ex: A101" className={fieldCls} /></FormField>
        <FormField label="Enseignant" required><select value={form.teacher} onChange={(e) => set({ teacher: e.target.value })} className={fieldCls}>{EDT_TEACHERS.map((t) => (<option key={t}>{t}</option>))}</select></FormField>
      </div>
      {isSupp && (
        <FormField label="Motif (optionnel)"><input type="text" value={form.reason} onChange={(e) => set({ reason: e.target.value })} placeholder="Ex: Rattrapage chapitre 4" className={fieldCls} /></FormField>
      )}
    </Modal>
  );
}

function EmploiDuTemps() {
  const [slots, setSlots] = useStateB(EDT_SEED_SLOTS);
  const [modal, setModal] = useStateB(null); // null | { mode:'add'|'edit', slot }
  const [view, setView] = useStateB('all');
  const [typeFilter, setTypeFilter] = useStateB('all');
  const [group, setGroup] = useStateB('M1');
  const [teacher, setTeacher] = useStateB(EDT_TEACHERS[0]);
  const [subject, setSubject] = useStateB(EDT_SUBJECTS[0]);
  const [student, setStudent] = useStateB('yassine');

  const matches = (s) => {
    if (typeFilter !== 'all' && (s.type || 'regular') !== typeFilter) return false;
    switch (view) {
      case 'group': return s.group === group;
      case 'teacher': return s.teacher === teacher;
      case 'subject': return s.subject === subject;
      case 'student': return EDT_STUDENTS[student].groups.includes(s.group);
      default: return true;
    }
  };
  const cellSlots = (day, time) => slots.filter((s) => s.day === day && s.time === time && matches(s));
  const suppCount = slots.filter((s) => s.type === 'supplementary').length;

  const openAdd = (day, time) => setModal({ mode: 'add', slot: day ? { day, time } : null });
  const openEdit = (slot) => setModal({ mode: 'edit', slot });
  const closeModal = () => setModal(null);
  const saveSlot = (form) => {
    if (form.id) {
      setSlots((list) => list.map((s) => (s.id === form.id ? { ...s, ...form } : s)));
    } else {
      setSlots((list) => [...list, { ...form, id: `slot-${Date.now()}` }]);
    }
    closeModal();
  };
  const deleteSlot = (id) => { setSlots((list) => list.filter((s) => s.id !== id)); closeModal(); };

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Emploi du temps" subtitle="Vue globale ou filtrée par groupe, enseignant, matière ou étudiant" action={{ label: 'Ajouter un créneau', icon: 'plus', onClick: () => openAdd() }} />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="bg-card rounded-lg p-4 border border-border space-y-4">
          <div className="flex flex-wrap gap-2">
            {EDT_VIEWS.map((v) => (
              <button key={v.id} onClick={() => setView(v.id)} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${view === v.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground hover:bg-muted/70'}`}>{v.label}</button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-border">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mt-3">Type de séance</span>
            <div className="flex flex-wrap gap-2 mt-3">
              {EDT_TYPE_FILTERS.map((f) => (
                <button key={f.id} onClick={() => setTypeFilter(f.id)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium border transition-colors ${
                  typeFilter === f.id
                    ? (f.id === 'supplementary' ? 'bg-status-yellow/15 text-status-yellow border-status-yellow' : 'bg-primary text-primary-foreground border-primary')
                    : 'bg-card text-foreground border-border hover:bg-muted'
                }`}>
                  {f.id === 'supplementary' && <Icon name="sparkles" size={14} />}
                  {f.label}
                  {f.id === 'supplementary' && <span className="text-xs opacity-80">({suppCount})</span>}
                </button>
              ))}
            </div>
          </div>
          {view !== 'all' && (
            <div className="max-w-xs">
              {view === 'group' && <select value={group} onChange={(e) => setGroup(e.target.value)} className={fieldCls}>{EDT_GROUPS.map((g) => (<option key={g}>{g}</option>))}</select>}
              {view === 'teacher' && <select value={teacher} onChange={(e) => setTeacher(e.target.value)} className={fieldCls}>{EDT_TEACHERS.map((t) => (<option key={t}>{t}</option>))}</select>}
              {view === 'subject' && <select value={subject} onChange={(e) => setSubject(e.target.value)} className={fieldCls}>{EDT_SUBJECTS.map((s) => (<option key={s}>{s}</option>))}</select>}
              {view === 'student' && <select value={student} onChange={(e) => setStudent(e.target.value)} className={fieldCls}>{Object.entries(EDT_STUDENTS).map(([id, s]) => (<option key={id} value={id}>{s.label}</option>))}</select>}
            </div>
          )}
          {view === 'student' && (
            <p className="text-sm text-muted-foreground">Emploi du temps réuni des groupes de {EDT_STUDENTS[student].label} : <span className="font-medium text-foreground">{EDT_STUDENTS[student].groups.join(', ')}</span></p>
          )}
        </div>
        <div className="bg-card rounded-lg p-4 border border-border overflow-x-auto">
          <table className="w-full text-sm" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
            <thead><tr>
              <th className="px-3 py-3 text-left font-semibold text-foreground w-24">Heure</th>
              {EDT_DAYS.map((day) => (<th key={day} className="px-3 py-3 text-center font-semibold text-foreground">{day}</th>))}
            </tr></thead>
            <tbody>{EDT_TIMES.map((time) => (
              <tr key={time}>
                <td className="px-3 py-2 align-top font-medium text-muted-foreground">{time}</td>
                {EDT_DAYS.map((day) => {
                  const cs = cellSlots(day, time);
                  return (
                    <td key={`${day}-${time}`} className="px-1.5 py-1.5 align-top border-l border-border" style={{ minWidth: 144 }}>
                      <div className="space-y-1.5">
                        {cs.map((s) => {
                          const supp = s.type === 'supplementary';
                          return (
                            <div key={s.id} onClick={() => openEdit(s)} className={`rounded-md p-2 cursor-pointer transition-colors text-left border ${supp ? 'bg-status-yellow/10 border-status-yellow/50 hover:bg-status-yellow/20' : 'bg-primary/10 border-primary/40 hover:bg-primary/20'}`}>
                              <div className="flex items-center gap-1">
                                {supp && <Icon name="sparkles" size={12} className="text-status-yellow flex-shrink-0" />}
                                <p className={`font-semibold text-xs leading-tight ${supp ? 'text-status-yellow' : 'text-primary'}`}>{s.subject}</p>
                              </div>
                              <p className="text-foreground mt-0.5" style={{ fontSize: 11 }}>{s.group} · {s.room}</p>
                              <p className="text-muted-foreground truncate" style={{ fontSize: 11 }}>{s.teacher}</p>
                              {supp && <p className="text-status-yellow/90 mt-0.5 font-medium" style={{ fontSize: 10 }}>Supp.{s.date ? ` · ${s.date.split('-').reverse().join('/')}` : ''}</p>}
                            </div>
                          );
                        })}
                        <button onClick={() => openAdd(day, time)} className="w-full py-1.5 text-muted-foreground hover:text-primary hover:bg-muted/50 transition-colors rounded text-sm" style={cs.length ? null : { height: 56 }}>+</button>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}</tbody>
          </table>
        </div>
        <div className="bg-muted rounded-lg p-4 text-sm text-muted-foreground flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-primary/30 border border-primary/50"></span> Séance régulière</span>
          <span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-status-yellow/30 border border-status-yellow/60"></span> <Icon name="sparkles" size={13} className="text-status-yellow" /> Séance supplémentaire (non décomptée)</span>
          <span>Cliquez un créneau pour le modifier ou le supprimer, ou « + » pour en ajouter un.</span>
        </div>
      </div>
      <SlotModal open={modal !== null} initial={modal && modal.slot} onClose={closeModal} onSave={saveSlot} onDelete={deleteSlot} />
    </div>
  );
}

/* ---------------- Enseignants & Salles ---------------- */
const ES_TEACHERS = [
  { id: '1', firstName: 'Siad', lastName: 'Mohammed', speciality: 'Mathématiques', phone: '0661234567', email: 'siad.mohammed@school.dz', hourlyRate: 3000 },
  { id: '2', firstName: 'Aïcha', lastName: 'Benhamza', speciality: 'Français', phone: '0661234568', email: 'aicha.benhamza@school.dz', hourlyRate: 2500 },
  { id: '3', firstName: 'Karim', lastName: 'Djamel', speciality: 'Anglais', phone: '0661234569', email: 'karim.djamel@school.dz', hourlyRate: 2500 },
  { id: '4', firstName: 'Fatima', lastName: 'Saïdi', speciality: 'Physique-Chimie', phone: '0661234570', email: 'fatima.saidi@school.dz', hourlyRate: 3500 },
  { id: '5', firstName: 'Youssef', lastName: 'Hadj', speciality: 'Histoire-Géographie', phone: '0661234571', email: 'youssef.hadj@school.dz', hourlyRate: 2000 },
];
const ES_ROOMS = [
  { id: 'r1', code: 'A101', capacity: 35, type: 'Classe', status: 'available' },
  { id: 'r2', code: 'A102', capacity: 35, type: 'Classe', status: 'available' },
  { id: 'r3', code: 'A103', capacity: 35, type: 'Classe', status: 'maintenance' },
  { id: 'r4', code: 'A104', capacity: 30, type: 'Classe', status: 'available' },
  { id: 'r5', code: 'Lab-A', capacity: 25, type: 'Laboratoire', status: 'available' },
  { id: 'r6', code: 'Lab-B', capacity: 25, type: 'Laboratoire', status: 'available' },
  { id: 'r7', code: 'Inf-A', capacity: 20, type: 'Informatique', status: 'available' },
  { id: 'r8', code: 'Gym', capacity: 50, type: 'Gymnase', status: 'available' },
];
const actionsCell = () => (
  <div className="flex gap-2">
    <button className="p-1.5 text-muted-foreground hover:text-primary transition-colors rounded hover:bg-muted"><Icon name="edit" size={16} /></button>
    <button className="p-1.5 text-muted-foreground hover:text-status-red transition-colors rounded hover:bg-muted"><Icon name="trash" size={16} /></button>
  </div>
);

function EnseignantsSalles() {
  const [activeTab, setActiveTab] = useStateB('teachers');
  const [isModalOpen, setIsModalOpen] = useStateB(false);
  const teachersContent = (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-muted rounded-lg p-4 text-center"><div className="text-2xl font-bold text-foreground">{ES_TEACHERS.length}</div><p className="text-sm text-muted-foreground">Enseignants</p></div>
        <div className="bg-muted rounded-lg p-4 text-center"><div className="text-2xl font-bold text-primary">{fmtB(Math.round(ES_TEACHERS.reduce((s, t) => s + t.hourlyRate, 0) / ES_TEACHERS.length))} DA</div><p className="text-sm text-muted-foreground">Tarif moyen/h</p></div>
        <div className="bg-muted rounded-lg p-4 text-center"><div className="text-2xl font-bold text-status-green">{ES_TEACHERS.filter((t) => t.hourlyRate >= 3000).length}</div><p className="text-sm text-muted-foreground">Spécialistes</p></div>
        <div className="bg-muted rounded-lg p-4 text-center"><div className="text-2xl font-bold text-foreground">{new Set(ES_TEACHERS.map((t) => t.speciality)).size}</div><p className="text-sm text-muted-foreground">Spécialités</p></div>
      </div>
      <DataTable
        columns={[
          { key: 'firstName', label: 'Nom', render: (v, row) => `${v} ${row.lastName}`, width: '22%' },
          { key: 'speciality', label: 'Spécialité', width: '18%' },
          { key: 'email', label: 'Email', width: '25%' },
          { key: 'phone', label: 'Téléphone', width: '15%' },
          { key: 'hourlyRate', label: 'Tarif/h', render: (v) => `${fmtB(v)} DA`, width: '12%' },
          { key: 'id', label: 'Actions', render: actionsCell, width: '8%' },
        ]}
        data={ES_TEACHERS} keyField="id"
      />
    </div>
  );
  const roomsContent = (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-muted rounded-lg p-4 text-center"><div className="text-2xl font-bold text-foreground">{ES_ROOMS.length}</div><p className="text-sm text-muted-foreground">Salles</p></div>
        <div className="bg-muted rounded-lg p-4 text-center"><div className="text-2xl font-bold text-status-green">{ES_ROOMS.filter((r) => r.status === 'available').length}</div><p className="text-sm text-muted-foreground">Disponibles</p></div>
        <div className="bg-muted rounded-lg p-4 text-center"><div className="text-2xl font-bold text-status-yellow">{ES_ROOMS.filter((r) => r.status === 'maintenance').length}</div><p className="text-sm text-muted-foreground">Maintenance</p></div>
        <div className="bg-muted rounded-lg p-4 text-center"><div className="text-2xl font-bold text-foreground">{ES_ROOMS.reduce((s, r) => s + r.capacity, 0)}</div><p className="text-sm text-muted-foreground">Capacité totale</p></div>
      </div>
      <DataTable
        columns={[
          { key: 'code', label: 'Code', width: '15%' },
          { key: 'type', label: 'Type', width: '20%' },
          { key: 'capacity', label: 'Capacité', render: (v) => `${v} places`, width: '15%' },
          { key: 'status', label: 'Statut', width: '20%', render: (v) => (
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${v === 'available' ? 'bg-status-green/20 text-status-green' : 'bg-status-yellow/20 text-status-yellow'}`}>{v === 'available' ? 'Disponible' : 'Maintenance'}</span>
          ) },
          { key: 'id', label: 'Actions', render: actionsCell, width: '8%' },
        ]}
        data={ES_ROOMS} keyField="id"
      />
    </div>
  );
  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Enseignants & Salles" subtitle="Gestion des enseignants et des salles" action={{ label: activeTab === 'teachers' ? 'Ajouter un enseignant' : 'Ajouter une salle', onClick: () => setIsModalOpen(true) }} />
      <div className="flex-1 overflow-y-auto p-6">
        <Tabs defaultTab="teachers" onTabChange={setActiveTab} tabs={[ { id: 'teachers', label: 'Enseignants', content: teachersContent }, { id: 'rooms', label: 'Salles', content: roomsContent } ]} />
      </div>
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={activeTab === 'teachers' ? 'Ajouter un enseignant' : 'Ajouter une salle'}
        actions={<div className="flex gap-3">
          <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors">Annuler</button>
          <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded hover:opacity-90 transition-opacity">Créer</button>
        </div>}>
        {activeTab === 'teachers' ? (
          <React.Fragment>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Prénom" required><input type="text" placeholder="Ex: Siad" className={fieldCls} /></FormField>
              <FormField label="Nom" required><input type="text" placeholder="Ex: Mohammed" className={fieldCls} /></FormField>
            </div>
            <FormField label="Spécialité" required><input type="text" placeholder="Ex: Mathématiques" className={fieldCls} /></FormField>
            <FormField label="Email" required><input type="email" placeholder="ex@school.dz" className={fieldCls} /></FormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Téléphone" required><input type="tel" placeholder="0661234567" className={fieldCls} /></FormField>
              <FormField label="Tarif/heure (DA)" required><input type="number" placeholder="3000" className={fieldCls} /></FormField>
            </div>
          </React.Fragment>
        ) : (
          <React.Fragment>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Code" required><input type="text" placeholder="Ex: A101" className={fieldCls} /></FormField>
              <FormField label="Capacité" required><input type="number" placeholder="35" className={fieldCls} /></FormField>
            </div>
            <FormField label="Type" required><select className={fieldCls}><option>Classe</option><option>Laboratoire</option><option>Informatique</option><option>Gymnase</option></select></FormField>
            <FormField label="Statut" required><select className={fieldCls}><option>Disponible</option><option>Maintenance</option></select></FormField>
          </React.Fragment>
        )}
      </Modal>
    </div>
  );
}

/* ---------------- Paramètres ---------------- */
function Parametres() {
  const [schoolName, setSchoolName] = useStateB('Lycée Al-Farabi');
  const [academicYear, setAcademicYear] = useStateB('2024-2025');
  const [schoolPhone, setSchoolPhone] = useStateB('0561234567');
  const [schoolEmail, setSchoolEmail] = useStateB('info@lycee-alfarabi.dz');
  const [schoolAddress, setSchoolAddress] = useStateB('123 Rue Principale, Alger, DZ');
  const [currency, setCurrency] = useStateB('DZD');
  const [dateFormat, setDateFormat] = useStateB('dd/mm/yyyy');
  const [language, setLanguage] = useStateB('fr');
  const [n1, setN1] = useStateB(true);
  const [n2, setN2] = useStateB(true);
  const [n3, setN3] = useStateB(true);
  const items = [
    { id: 'general', title: "Informations générales de l'école", content: (
      <div className="space-y-4">
        <FormField label="Nom de l'école"><input type="text" value={schoolName} onChange={(e) => setSchoolName(e.target.value)} className={fieldCls} /></FormField>
        <FormField label="Année académique"><input type="text" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} placeholder="Ex: 2024-2025" className={fieldCls} /></FormField>
        <FormField label="Téléphone"><input type="tel" value={schoolPhone} onChange={(e) => setSchoolPhone(e.target.value)} className={fieldCls} /></FormField>
        <FormField label="Email"><input type="email" value={schoolEmail} onChange={(e) => setSchoolEmail(e.target.value)} className={fieldCls} /></FormField>
        <FormField label="Adresse"><textarea value={schoolAddress} onChange={(e) => setSchoolAddress(e.target.value)} rows={3} className={fieldCls} /></FormField>
      </div>
    ) },
    { id: 'localization', title: 'Localisation et format', content: (
      <div className="space-y-4">
        <FormField label="Devise"><select value={currency} onChange={(e) => setCurrency(e.target.value)} className={fieldCls}><option value="DZD">Dinar Algérien (DA)</option><option value="USD">Dollar Américain ($)</option><option value="EUR">Euro (€)</option></select></FormField>
        <FormField label="Format de date"><select value={dateFormat} onChange={(e) => setDateFormat(e.target.value)} className={fieldCls}><option value="dd/mm/yyyy">JJ/MM/YYYY (Française)</option><option value="mm/dd/yyyy">MM/JJ/YYYY (Américaine)</option><option value="yyyy-mm-dd">YYYY-MM-JJ (ISO)</option></select></FormField>
        <FormField label="Langue"><select value={language} onChange={(e) => setLanguage(e.target.value)} className={fieldCls}><option value="fr">Français</option><option value="ar">Arabe</option><option value="en">English</option></select></FormField>
      </div>
    ) },
    { id: 'notifications', title: 'Notifications et alertes', content: (
      <div className="space-y-4">
        {[ ['Notifications générales', 'Activer les notifications du système', n1, setN1], ['Rappels de paiement', 'Envoyer des rappels pour les paiements en attente', n2, setN2], ['Alertes de présence', 'Alerter sur les absences importantes', n3, setN3] ].map(([t, d, val, setter], i) => (
          <div key={i} className="flex items-center justify-between p-3 bg-muted rounded">
            <div><p className="font-medium text-foreground">{t}</p><p className="text-sm text-muted-foreground">{d}</p></div>
            <input type="checkbox" checked={val} onChange={(e) => setter(e.target.checked)} className="w-5 h-5 cursor-pointer" />
          </div>
        ))}
      </div>
    ) },
    { id: 'security', title: 'Sécurité et compte', content: (
      <div className="space-y-4">
        <div className="space-y-2">
          <h4 className="font-medium text-foreground">Gestion du compte</h4>
          <button className="w-full px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors">Changer le mot de passe</button>
          <button className="w-full px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors">Authentification à deux facteurs</button>
          <button className="w-full px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors">Sessions actives</button>
        </div>
        <div className="border-t border-border pt-4 space-y-2">
          <h4 className="font-medium text-foreground">Données</h4>
          <button className="w-full px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors">Exporter les données</button>
          <button className="w-full px-4 py-2 text-sm font-medium text-status-red border border-status-red rounded hover:bg-status-red/10 transition-colors">Supprimer le compte</button>
        </div>
      </div>
    ) },
    { id: 'system', title: 'Informations système', content: (
      <div className="space-y-3 text-sm">
        {[ ['Version du système:', '1.0.0'], ['Dernière mise à jour:', '15 Jan 2024'], ['Base de données:', 'Optimisée'], ['Stockage utilisé:', '2.4 GB / 10 GB'] ].map(([k, v], i) => (
          <div key={i} className="flex justify-between p-3 bg-muted rounded"><span className="text-muted-foreground">{k}</span><span className="font-medium text-foreground">{v}</span></div>
        ))}
        <button className="w-full px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors mt-2">Vérifier les mises à jour</button>
      </div>
    ) },
  ];
  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Paramètres" subtitle="Configuration du système" action={{ label: 'Enregistrer les modifications', onClick: () => {} }} />
      <div className="flex-1 overflow-y-auto p-6 max-w-4xl">
        <div className="space-y-6">
          <div className="bg-primary/10 border border-primary rounded-lg p-4">
            <p className="text-sm text-foreground">Toutes les modifications aux paramètres sont automatiquement enregistrées. Contactez le support technique en cas de problème.</p>
          </div>
          <Accordion items={items} defaultOpen="general" />
          <div className="border-t border-border pt-6 flex gap-3 justify-end">
            <button className="px-6 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors">Réinitialiser</button>
            <button className="px-6 py-2 text-sm font-medium text-primary-foreground bg-primary rounded hover:opacity-90 transition-opacity flex items-center gap-2"><Icon name="save" size={18} /> Enregistrer</button>
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { Eleves, Matieres, EmploiDuTemps, EnseignantsSalles, Parametres });
