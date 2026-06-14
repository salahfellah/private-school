/* ============================================================
   SCOLARIS — Emploi du temps (week calendar, conflicts, add session)
   ============================================================ */
const { useState: useSchState, useEffect: useSchEffect } = React;

const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi'];
const DAYS_SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu'];
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
const HOUR_H = 58; // px per hour
const DAY_START = 8;

/* sessions: day 0-4, start/end in decimal hours */
const SCHEDULE = [
  { id: 'e1', day: 1, start: 8, end: 9.5, subjectId: 'mat', group: 'M1', teacherId: 't1', room: 'A101' },
  { id: 'e2', day: 1, start: 8, end: 9.5, subjectId: 'phy', group: 'P1', teacherId: 't2', room: 'A101' }, // conflict room A101
  { id: 'e3', day: 1, start: 9.75, end: 11.25, subjectId: 'fra', group: 'F1', teacherId: 't3', room: 'A102' },
  { id: 'e4', day: 1, start: 13.5, end: 15, subjectId: 'ang', group: 'A1', teacherId: 't4', room: 'A103' },
  { id: 'e5', day: 2, start: 8, end: 9.5, subjectId: 'mat', group: 'M2', teacherId: 't1', room: 'A101' },
  { id: 'e6', day: 2, start: 10, end: 11.5, subjectId: 'svt', group: 'S1', teacherId: 't5', room: 'Lab-B' },
  { id: 'e7', day: 2, start: 13.5, end: 15, subjectId: 'phy', group: 'P2', teacherId: 't2', room: 'Lab-A' },
  { id: 'e8', day: 3, start: 9, end: 10.5, subjectId: 'fra', group: 'F2', teacherId: 't3', room: 'A102' },
  { id: 'e9', day: 3, start: 11, end: 12.5, subjectId: 'ang', group: 'A2', teacherId: 't4', room: 'A103' },
  { id: 'e10', day: 3, start: 15, end: 16.5, subjectId: 'mat', group: 'M3', teacherId: 't1', room: 'A104' },
  { id: 'e11', day: 4, start: 8, end: 9.5, subjectId: 'hge', group: 'H1', teacherId: 't6', room: 'A105' },
  { id: 'e12', day: 4, start: 10, end: 11.5, subjectId: 'phy', group: 'P1', teacherId: 't2', room: 'Lab-A' },
  { id: 'e13', day: 4, start: 13.5, end: 15, subjectId: 'svt', group: 'S1', teacherId: 't5', room: 'Lab-B' },
  { id: 'e14', day: 0, start: 9, end: 10.5, subjectId: 'mat', group: 'M1', teacherId: 't1', room: 'A101' },
  { id: 'e15', day: 0, start: 11, end: 12.5, subjectId: 'ang', group: 'A1', teacherId: 't4', room: 'A103' },
];

/* detect overlaps that share a room or teacher */
function findConflicts(items) {
  const conflictIds = new Set();
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j];
    if (a.day !== b.day) continue;
    const overlap = a.start < b.end && b.start < a.end;
    if (overlap && (a.room === b.room || a.teacherId === b.teacherId)) { conflictIds.add(a.id); conflictIds.add(b.id); }
  }
  return conflictIds;
}
const fmtHour = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}`;

function AddSessionModal({ open, onClose, session }) {
  const isEdit = !!session;
  const subj = session && subjectById(session.subjectId);
  return (
    <Modal open={open} onClose={onClose} icon="calendar-plus" title={isEdit ? 'Modifier la séance' : 'Nouvelle séance'} subtitle={isEdit ? `${subj.name} · ${session.group}` : 'Planifier un créneau'}
      footer={<><Button variant="ghost" onClick={onClose}>Annuler</Button><Button variant="primary" icon="check" onClick={onClose}>{isEdit ? 'Enregistrer' : 'Planifier'}</Button></>}>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Matière" required><select className="field focus-ring" defaultValue={subj && subj.name}>{SUBJECTS.map((s) => <option key={s.id}>{s.name}</option>)}</select></FormField>
        <FormField label="Groupe" required><select className="field focus-ring" defaultValue={session && session.group}>{(subj || SUBJECTS[0]).groups.map((g) => <option key={g.id}>{g.name}</option>)}</select></FormField>
        <FormField label="Jour"><select className="field focus-ring" defaultValue={session && DAYS[session.day]}>{DAYS.map((d) => <option key={d}>{d}</option>)}</select></FormField>
        <FormField label="Salle"><select className="field focus-ring" defaultValue={session && session.room}>{ROOMS.map((r) => <option key={r.id}>{r.code}</option>)}</select></FormField>
        <FormField label="Début"><input className="field focus-ring" type="time" defaultValue={session ? fmtHour(session.start) : '08:00'} /></FormField>
        <FormField label="Fin"><input className="field focus-ring" type="time" defaultValue={session ? fmtHour(session.end) : '09:30'} /></FormField>
      </div>
      <FormField label="Enseignant"><select className="field focus-ring" defaultValue={session && teacherFull(session.teacherId)}>{TEACHERS.map((t) => <option key={t.id}>{t.first} {t.last}</option>)}</select></FormField>
    </Modal>
  );
}

function ScheduleScreen() {
  const [addOpen, setAddOpen] = useSchState(false);
  const [filterSubj, setFilterSubj] = useSchState('all');
  const [sel, setSel] = useSchState(null);
  const [editSession, setEditSession] = useSchState(null);
  const [delSession, setDelSession] = useSchState(null);
  useSchEffect(() => {
    const h = (e) => { if (e.detail.name === 'add-session') setAddOpen(true); };
    window.addEventListener('scolaris:cmd', h);
    return () => window.removeEventListener('scolaris:cmd', h);
  }, []);

  const conflicts = findConflicts(SCHEDULE);
  const visible = SCHEDULE.filter((e) => filterSubj === 'all' || e.subjectId === filterSubj);

  /* layout overlapping events side by side per day */
  const layoutDay = (day) => {
    const evs = visible.filter((e) => e.day === day).sort((a, b) => a.start - b.start);
    const cols = [];
    return evs.map((e) => {
      let col = 0;
      while (cols[col] && cols[col] > e.start) col++;
      cols[col] = e.end;
      const sameTime = evs.filter((x) => x.start < e.end && e.start < x.end);
      return { ...e, col, span: Math.max(sameTime.length, 1) };
    });
  };

  return (
    <Page>
      <PageHeader title="Emploi du temps" subtitle="Semaine du 8 au 12 juin 2026">
        <div className="flex items-center gap-2">
          <select className="field focus-ring !h-9 !w-auto text-[13px]" value={filterSubj} onChange={(e) => setFilterSubj(e.target.value)}>
            <option value="all">Toutes les matières</option>
            {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <Button variant="secondary" icon="printer">Imprimer</Button>
          <Button variant="primary" icon="plus" onClick={() => setAddOpen(true)}>Séance</Button>
        </div>
      </PageHeader>
      <PageBody className="!py-4">
        {conflicts.size > 0 && (
          <div className="flex items-center gap-3 px-4 py-2.5 mb-4 rounded-[var(--r-md)] bg-danger-weak border border-[color-mix(in_oklab,var(--c-danger)_30%,transparent)]">
            <Icon name="alert-triangle" size={18} className="text-danger flex-shrink-0" />
            <p className="text-[13px] text-fg flex-1"><span className="font-semibold text-danger">{conflicts.size / 2} conflit{conflicts.size > 2 ? 's' : ''} détecté{conflicts.size > 2 ? 's' : ''}</span> — chevauchement de salle ou d'enseignant. Lundi 08:00 : Salle A101 réservée deux fois.</p>
            <Button variant="secondary" size="sm">Résoudre</Button>
          </div>
        )}

        <Card pad={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <div style={{ minWidth: 760 }}>
              {/* header row */}
              <div className="grid border-b border-border bg-surface2" style={{ gridTemplateColumns: `56px repeat(${DAYS.length}, 1fr)` }}>
                <div className="border-r border-border" />
                {DAYS.map((d, i) => (
                  <div key={d} className="px-3 py-2.5 text-center border-r border-border last:border-0">
                    <p className="text-[13px] font-semibold text-fg">{d}</p>
                    <p className="text-[11px] text-subtle tnum">{8 + i} juin</p>
                  </div>
                ))}
              </div>
              {/* grid body */}
              <div className="grid relative" style={{ gridTemplateColumns: `56px repeat(${DAYS.length}, 1fr)` }}>
                {/* hour gutter */}
                <div className="border-r border-border">
                  {HOURS.map((h) => <div key={h} className="relative border-b border-border" style={{ height: HOUR_H }}><span className="absolute -top-2 right-2 text-[11px] text-subtle tnum">{fmtHour(h)}</span></div>)}
                </div>
                {DAYS.map((_, dayIdx) => (
                  <div key={dayIdx} className="relative border-r border-border last:border-0">
                    {HOURS.map((h) => <div key={h} className="border-b border-border" style={{ height: HOUR_H }} />)}
                    {layoutDay(dayIdx).map((e) => {
                      const subj = subjectById(e.subjectId);
                      const top = (e.start - DAY_START) * HOUR_H;
                      const height = (e.end - e.start) * HOUR_H - 3;
                      const isConf = conflicts.has(e.id);
                      const widthPct = 100 / e.span;
                      return (
                        <button key={e.id} onClick={() => setSel(e)}
                          className="absolute rounded-[var(--r-sm)] px-2 py-1.5 text-left overflow-hidden transition-all hover:z-20 hover:shadow-md focus-ring"
                          style={{
                            top: top + 1, height, left: `calc(${e.col * widthPct}% + 2px)`, width: `calc(${widthPct}% - 4px)`,
                            background: `color-mix(in oklab, ${subj.color} ${document.documentElement.dataset.theme === 'dark' ? '26%' : '14%'}, var(--c-surface))`,
                            borderLeft: `3px solid ${subj.color}`,
                            boxShadow: isConf ? '0 0 0 1.5px var(--c-danger)' : 'none',
                          }}>
                          <div className="flex items-center gap-1">
                            <span className="text-[11.5px] font-semibold truncate" style={{ color: subj.color }}>{subj.code}·{e.group}</span>
                            {isConf && <Icon name="alert-triangle" size={11} className="text-danger flex-shrink-0" />}
                          </div>
                          {height > 34 && <p className="text-[10.5px] text-muted truncate mt-0.5">{e.room} · {teacherName(e.teacherId).replace(/^(Dr|Pr|M)\.\s/, '')}</p>}
                          {height > 50 && <p className="text-[10px] text-subtle truncate">{fmtHour(e.start)}–{fmtHour(e.end)}</p>}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* legend */}
        <div className="flex items-center gap-x-5 gap-y-2 flex-wrap mt-4 px-1">
          {SUBJECTS.map((s) => <span key={s.id} className="flex items-center gap-2 text-[12.5px] text-muted"><span className="w-3 h-3 rounded-[3px]" style={{ background: s.color }} />{s.name}</span>)}
        </div>
      </PageBody>

      {/* session detail drawer */}
      <Drawer open={!!sel} onClose={() => setSel(null)} title="Détail de la séance" width={400}
        footer={sel && <><Button variant="ghost" icon="trash" className="!text-danger mr-auto" onClick={() => { setDelSession(sel); setSel(null); }}>Supprimer</Button><Button variant="secondary" icon="edit" onClick={() => { setEditSession(sel); setSel(null); }}>Modifier</Button></>}>
        {sel && (() => { const subj = subjectById(sel.subjectId); const roster = rosterFor(sel.subjectId, sel.group); return (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center justify-center w-11 h-11 rounded-[var(--r-md)] text-[13px] font-bold" style={{ background: `color-mix(in oklab, ${subj.color} 16%, var(--c-surface))`, color: subj.color }}>{subj.code}</span>
              <div><p className="text-[16px] font-semibold text-fg">{subj.name}</p><p className="text-[12.5px] text-muted">Groupe {sel.group}</p></div>
            </div>
            {conflicts.has(sel.id) && <div className="flex items-center gap-2 px-3 py-2 rounded-[var(--r-md)] bg-danger-weak text-danger text-[12.5px]"><Icon name="alert-triangle" size={15} />Conflit de salle détecté sur ce créneau.</div>}
            <div className="card" style={{ padding: 14 }}>
              <StatRow label="Jour" value={DAYS[sel.day]} />
              <StatRow label="Horaire" value={`${fmtHour(sel.start)} – ${fmtHour(sel.end)}`} />
              <StatRow label="Salle" value={sel.room} tone={conflicts.has(sel.id) ? 'danger' : undefined} />
              <StatRow label="Enseignant" value={teacherFull(sel.teacherId)} />
              <StatRow label="Élèves inscrits" value={roster.length} />
            </div>
            <Button variant="primary" icon="clipboard-check">Faire l'appel</Button>
          </div>
        ); })()}
      </Drawer>
      <AddSessionModal open={addOpen} onClose={() => setAddOpen(false)} />
      <AddSessionModal open={!!editSession} onClose={() => setEditSession(null)} session={editSession} />
      <ConfirmDialog open={!!delSession} onClose={() => setDelSession(null)} title="Supprimer la séance ?" confirmLabel="Supprimer"
        body={delSession ? `La séance ${subjectById(delSession.subjectId).name} · ${delSession.group} du ${DAYS[delSession.day]} ${fmtHour(delSession.start)} sera retirée de l'emploi du temps.` : ''} />
    </Page>
  );
}

Object.assign(window, { ScheduleScreen, SCHEDULE, findConflicts });
