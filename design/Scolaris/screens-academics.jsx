/* ============================================================
   SCOLARIS — Matières & Groupes (hierarchy), Enseignants, Salles
   ============================================================ */
const { useState: useAcaState, useEffect: useAcaEffect } = React;

/* ---------- SUBJECTS & GROUPS (hierarchy) ---------- */
function SubjectsScreen({ onNavigate }) {
  const [expanded, setExpanded] = useAcaState(['mat']);
  const [addOpen, setAddOpen] = useAcaState(false);
  const [editSubj, setEditSubj] = useAcaState(null);
  const [delSubj, setDelSubj] = useAcaState(null);
  const [addGroupSubj, setAddGroupSubj] = useAcaState(null);
  const [editGroup, setEditGroup] = useAcaState(null); // { subject, group }
  const toggle = (id) => setExpanded((e) => e.includes(id) ? e.filter((x) => x !== id) : [...e, id]);
  const totalGroups = SUBJECTS.reduce((s, x) => s + x.groups.length, 0);

  useAcaEffect(() => {
    const h = (e) => { if (e.detail.name === 'add-subject') setAddOpen(true); };
    window.addEventListener('scolaris:cmd', h);
    return () => window.removeEventListener('scolaris:cmd', h);
  }, []);

  return (
    <Page>
      <PageHeader title="Matières & Groupes" subtitle={`${SUBJECTS.length} matières · ${totalGroups} groupes`}>
        <Button variant="secondary" icon="layout-grid">Groupes</Button>
        <Button variant="primary" icon="plus" onClick={() => setAddOpen(true)}>Nouvelle matière</Button>
      </PageHeader>
      <PageBody>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
          <KpiCard label="Matières" value={SUBJECTS.length} icon="book-open" />
          <KpiCard label="Groupes actifs" value={totalGroups} icon="layout-grid" />
          <KpiCard label="Élèves inscrits" value={STUDENTS.length} icon="users" />
          <KpiCard label="Frais moyen" value={money(Math.round(SUBJECTS.reduce((s, x) => s + x.fee, 0) / SUBJECTS.length))} icon="wallet" foot="par mois" />
        </div>

        <div className="flex flex-col gap-2.5">
          {SUBJECTS.map((subj) => {
            const open = expanded.includes(subj.id);
            const totalStudents = subj.groups.reduce((s, g) => s + rosterFor(subj.id, g.id).length, 0);
            return (
              <Card key={subj.id} pad={false} className="overflow-hidden card-hover">
                <div className="w-full flex items-center gap-2 px-4 py-3.5">
                  <button onClick={() => toggle(subj.id)} className="flex items-center gap-3.5 flex-1 min-w-0 text-left bg-transparent border-0 p-0 cursor-pointer">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-[var(--r-md)] text-[13px] font-bold flex-shrink-0" style={{ background: `color-mix(in oklab, ${subj.color} 16%, var(--c-surface))`, color: subj.color }}>{subj.code}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2"><p className="text-[14.5px] font-semibold text-fg">{subj.name}</p><Badge tone="neutral">{subj.groups.length} groupes</Badge></div>
                      <p className="text-[12px] text-muted mt-0.5">{teacherName(subj.teacherId)} · {subj.level}</p>
                    </div>
                    <div className="hidden sm:flex items-center gap-6 mr-1">
                      <div className="text-right"><p className="text-[11px] text-subtle">Élèves</p><p className="text-[14px] font-semibold tnum">{totalStudents}</p></div>
                      <div className="text-right"><p className="text-[11px] text-subtle">Frais/mois</p><p className="text-[14px] font-semibold tnum">{money(subj.fee)}</p></div>
                    </div>
                    <Icon name="chevron-down" size={18} className="text-subtle flex-shrink-0 transition-transform" style={{ transform: open ? 'rotate(180deg)' : 'none' }} />
                  </button>
                  <Menu trigger={<button className="btn btn-ghost btn-icon btn-sm flex-shrink-0"><Icon name="more-horizontal" size={17} /></button>} items={[
                    { icon: 'edit', label: 'Modifier la matière', onClick: () => setEditSubj(subj) },
                    { icon: 'plus', label: 'Ajouter un groupe', onClick: () => setAddGroupSubj(subj) },
                    { icon: 'user-check', label: 'Réassigner l\'enseignant', onClick: () => setEditSubj(subj) },
                    { divider: true },
                    { icon: 'trash', label: 'Supprimer', danger: true, onClick: () => setDelSubj(subj) },
                  ]} />
                </div>
                {open && (
                  <div className="border-t border-border bg-surface2 px-4 py-3 animate-fade">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {subj.groups.map((g) => {
                        const roster = rosterFor(subj.id, g.id);
                        return (
                          <button key={g.id} onClick={() => setEditGroup({ subject: subj, group: g })} className="card card-hover flex items-center gap-3 px-3 py-2.5 text-left cursor-pointer">
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-[var(--r-sm)] bg-surface2 text-[12px] font-bold flex-shrink-0" style={{ color: subj.color }}>{g.name}</span>
                            <div className="flex-1 min-w-0"><p className="text-[13px] font-medium text-fg">Groupe {g.name}</p><p className="text-[11px] text-subtle">{g.spw} séances/sem · {g.room}</p></div>
                            <div className="flex -space-x-1.5">
                              {roster.slice(0, 3).map((s) => <Avatar key={s.id} name={`${s.first} ${s.last}`} color={s.color} size={24} />)}
                              {roster.length > 3 && <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-surface3 text-[10px] font-semibold text-muted ring-line">+{roster.length - 3}</span>}
                            </div>
                          </button>
                        );
                      })}
                      <button onClick={() => setAddGroupSubj(subj)} className="card flex items-center justify-center gap-2 px-3 py-2.5 text-muted hover:text-fg hover:border-border-strong transition-colors border-dashed"><Icon name="plus" size={15} />Ajouter un groupe</button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </PageBody>

      <SubjectModal open={addOpen} onClose={() => setAddOpen(false)} />
      <SubjectModal open={!!editSubj} onClose={() => setEditSubj(null)} subject={editSubj} />
      <GroupModal open={!!addGroupSubj} onClose={() => setAddGroupSubj(null)} subject={addGroupSubj} />
      <GroupModal open={!!editGroup} onClose={() => setEditGroup(null)} subject={editGroup && editGroup.subject} group={editGroup && editGroup.group} />
      <ConfirmDialog open={!!delSubj} onClose={() => setDelSubj(null)} title="Supprimer la matière ?" confirmLabel="Supprimer"
        body={delSubj ? `« ${delSubj.name} » et ses ${delSubj.groups.length} groupe(s) seront retirés. Les élèves resteront inscrits aux autres matières. Cette action est irréversible.` : ''} />
    </Page>
  );
}

/* ---------- TEACHERS ---------- */
const TEACHER_STATUS = { available: { tone: 'success', label: 'Disponible' }, busy: { tone: 'warning', label: 'En cours' }, leave: { tone: 'neutral', label: 'En congé' } };
function TeachersScreen() {
  const [q, setQ] = useAcaState('');
  const [addOpen, setAddOpen] = useAcaState(false);
  const [editT, setEditT] = useAcaState(null);
  const [delT, setDelT] = useAcaState(null);
  const list = TEACHERS.filter((t) => `${t.first} ${t.last} ${t.specialty}`.toLowerCase().includes(q.toLowerCase()));

  useAcaEffect(() => {
    const h = (e) => { if (e.detail.name === 'add-teacher') setAddOpen(true); };
    window.addEventListener('scolaris:cmd', h);
    return () => window.removeEventListener('scolaris:cmd', h);
  }, []);

  return (
    <Page>
      <PageHeader title="Enseignants" subtitle={`${TEACHERS.length} enseignants`}>
        <SearchInput value={q} onChange={setQ} placeholder="Rechercher…" className="w-[220px] hidden sm:block" />
        <Button variant="primary" icon="plus" onClick={() => setAddOpen(true)}>Nouvel enseignant</Button>
      </PageHeader>
      <PageBody>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {list.map((t) => {
            const st = TEACHER_STATUS[t.status];
            const subs = SUBJECTS.filter((s) => s.teacherId === t.id);
            return (
              <Card key={t.id} className="card-hover">
                <div className="flex items-start gap-3">
                  <Avatar name={`${t.first} ${t.last}`} color={t.color} size={48} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-semibold text-fg truncate">{t.title} {t.first} {t.last}</p>
                    <p className="text-[12.5px] text-muted">{t.specialty}</p>
                    <div className="mt-1.5"><Badge tone={st.tone} dot>{st.label}</Badge></div>
                  </div>
                  <Menu trigger={<button className="btn btn-ghost btn-icon btn-sm -mr-1.5"><Icon name="more-horizontal" size={17} /></button>} items={[
                    { icon: 'edit', label: 'Modifier', onClick: () => setEditT(t) },
                    { icon: 'calendar', label: 'Emploi du temps' },
                    { icon: 'wallet', label: 'Fiche de paie' },
                    { divider: true },
                    { icon: 'trash', label: 'Supprimer', danger: true, onClick: () => setDelT(t) },
                  ]} />
                </div>
                <div className="divider my-3.5" />
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div><p className="text-[17px] font-semibold text-fg tnum">{subs.length}</p><p className="text-[11px] text-subtle">Matières</p></div>
                  <div><p className="text-[17px] font-semibold text-fg tnum">{t.hours}</p><p className="text-[11px] text-subtle">h/semaine</p></div>
                  <div><p className="text-[17px] font-semibold text-fg tnum">{fmtInt(t.rate)}</p><p className="text-[11px] text-subtle">DA/séance</p></div>
                </div>
                <div className="flex items-center gap-3 mt-3.5 pt-3 border-t border-border">
                  <InfoChip icon="phone">{t.phone}</InfoChip>
                </div>
              </Card>
            );
          })}
        </div>
      </PageBody>

      <TeacherModal open={addOpen} onClose={() => setAddOpen(false)} />
      <TeacherModal open={!!editT} onClose={() => setEditT(null)} teacher={editT} />
      <ConfirmDialog open={!!delT} onClose={() => setDelT(null)} title="Supprimer l'enseignant ?" confirmLabel="Supprimer"
        body={delT ? `${delT.title} ${delT.first} ${delT.last} sera retiré du corps enseignant. Ses matières devront être réassignées.` : ''} />
    </Page>
  );
}

/* ---------- ROOMS ---------- */
const ROOM_STATUS = { available: { tone: 'success', label: 'Libre' }, occupied: { tone: 'primary', label: 'Occupée' }, maintenance: { tone: 'warning', label: 'Maintenance' } };
function RoomsScreen() {
  const [addOpen, setAddOpen] = useAcaState(false);
  const [editR, setEditR] = useAcaState(null);
  const [delR, setDelR] = useAcaState(null);

  useAcaEffect(() => {
    const h = (e) => { if (e.detail.name === 'add-room') setAddOpen(true); };
    window.addEventListener('scolaris:cmd', h);
    return () => window.removeEventListener('scolaris:cmd', h);
  }, []);

  return (
    <Page>
      <PageHeader title="Salles" subtitle={`${ROOMS.length} salles · capacité totale ${fmtInt(ROOMS.reduce((s, r) => s + r.capacity, 0))} places`}>
        <Button variant="primary" icon="plus" onClick={() => setAddOpen(true)}>Nouvelle salle</Button>
      </PageHeader>
      <PageBody>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
          <KpiCard label="Salles" value={ROOMS.length} icon="door-open" />
          <KpiCard label="Disponibles" value={ROOMS.filter((r) => r.status === 'available').length} icon="check-circle" sparkColor="var(--c-success)" />
          <KpiCard label="Occupées" value={ROOMS.filter((r) => r.status === 'occupied').length} icon="users" />
          <KpiCard label="Maintenance" value={ROOMS.filter((r) => r.status === 'maintenance').length} icon="alert-triangle" sparkColor="var(--c-warning)" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {ROOMS.map((r) => {
            const st = ROOM_STATUS[r.status];
            return (
              <Card key={r.id} className="card-hover">
                <div className="flex items-start justify-between">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-[var(--r-md)] bg-surface2 text-muted"><Icon name={r.icon} size={19} /></span>
                  <div className="flex items-center gap-0.5">
                    <Badge tone={st.tone} dot>{st.label}</Badge>
                    <Menu trigger={<button className="btn btn-ghost btn-icon btn-sm -mr-1.5"><Icon name="more-horizontal" size={16} /></button>} items={[
                      { icon: 'edit', label: 'Modifier', onClick: () => setEditR(r) },
                      { icon: 'calendar', label: 'Voir le planning' },
                      { divider: true },
                      { icon: 'trash', label: 'Supprimer', danger: true, onClick: () => setDelR(r) },
                    ]} />
                  </div>
                </div>
                <p className="text-[15px] font-semibold text-fg mt-3">{r.code}</p>
                <p className="text-[12.5px] text-muted">{r.type}</p>
                <div className="flex items-center gap-1.5 mt-2.5 text-[12.5px] text-muted"><Icon name="users" size={14} className="text-subtle" />{r.capacity} places</div>
              </Card>
            );
          })}
        </div>
      </PageBody>

      <RoomModal open={addOpen} onClose={() => setAddOpen(false)} />
      <RoomModal open={!!editR} onClose={() => setEditR(null)} room={editR} />
      <ConfirmDialog open={!!delR} onClose={() => setDelR(null)} title="Supprimer la salle ?" confirmLabel="Supprimer"
        body={delR ? `La salle « ${delR.code} » sera supprimée. Les séances qui s'y déroulent devront être réaffectées.` : ''} />
    </Page>
  );
}

Object.assign(window, { SubjectsScreen, TeachersScreen, RoomsScreen });
