/* ============================================================
   SCOLARIS — Présence : fast one-click attendance + mobile flow
   ============================================================ */
const { useState: useAttState, useMemo: useAttMemo } = React;

function AttendanceScreen() {
  const sessions = TODAY_SESSIONS;
  const [activeId, setActiveId] = useAttState('ts3');
  const active = sessions.find((s) => s.id === activeId);
  const subj = subjectById(active.subjectId);
  const roster = useAttMemo(() => rosterFor(active.subjectId, active.group), [activeId]);

  // attendance state: id -> 'present' | 'absent' | 'late' | undefined
  const [marks, setMarks] = useAttState(() => {
    const m = {}; roster.forEach((s, i) => { m[s.id] = i % 7 === 0 ? 'absent' : 'present'; }); return m;
  });
  // reset marks when switching sessions
  const [lastSess, setLastSess] = useAttState(activeId);
  if (lastSess !== activeId) {
    setLastSess(activeId);
    const m = {}; roster.forEach((s, i) => { m[s.id] = i % 7 === 0 ? 'absent' : 'present'; }); setMarks(m);
  }

  const set = (id, v) => setMarks((m) => ({ ...m, [id]: m[id] === v ? undefined : v }));
  const counts = roster.reduce((a, s) => { const v = marks[s.id]; if (v === 'present') a.present++; else if (v === 'absent') a.absent++; else if (v === 'late') a.late++; else a.none++; return a; }, { present: 0, absent: 0, late: 0, none: 0 });
  const allPresent = () => { const m = {}; roster.forEach((s) => m[s.id] = 'present'); setMarks(m); };
  const [saved, setSaved] = useAttState(false);

  const MARK_BTN = [
    { v: 'present', label: 'Présent', icon: 'check', tone: 'success' },
    { v: 'late', label: 'Retard', icon: 'clock', tone: 'warning' },
    { v: 'absent', label: 'Absent', icon: 'x', tone: 'danger' },
  ];

  return (
    <Page>
      <PageHeader title="Présence" subtitle="Mercredi 11 juin · faites l'appel en un clic">
        <Button variant="secondary" icon="history">Historique</Button>
      </PageHeader>
      <PageBody className="!py-4">
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-5">
          {/* session picker */}
          <aside className="flex flex-col gap-2">
            <p className="nav-sect !mt-0 !px-1">Séances du jour</p>
            {sessions.map((s) => {
              const sj = subjectById(s.subjectId);
              const on = s.id === activeId;
              return (
                <button key={s.id} onClick={() => setActiveId(s.id)}
                  className="text-left rounded-[var(--r-md)] p-3 border transition-all focus-ring"
                  style={on ? { borderColor: 'var(--c-primary)', background: 'var(--c-primary-weak)', boxShadow: 'var(--shadow-xs)' } : { borderColor: 'var(--c-border)', background: 'var(--c-surface)' }}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-[5px] text-[10px] font-bold" style={{ background: `color-mix(in oklab, ${sj.color} 16%, var(--c-surface))`, color: sj.color }}>{sj.code}</span>
                    <span className="text-[13.5px] font-semibold text-fg flex-1 truncate">{sj.name}</span>
                    {s.status === 'done' && <Icon name="check-circle" size={15} className="text-success" />}
                  </div>
                  <p className="text-[11.5px] text-muted">{s.from}–{s.to} · {s.group} · Salle {s.room}</p>
                </button>
              );
            })}
          </aside>

          {/* roster */}
          <div>
            {/* sticky summary bar */}
            <div className="sticky top-0 z-10 mb-3">
              <Card pad={false} className="elevate">
                <div className="flex items-center gap-3 px-4 py-3 flex-wrap">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-[var(--r-md)] text-[12px] font-bold" style={{ background: `color-mix(in oklab, ${subj.color} 16%, var(--c-surface))`, color: subj.color }}>{subj.code}</span>
                    <div className="min-w-0"><p className="text-[14px] font-semibold text-fg truncate">{subj.name} · {active.group}</p><p className="text-[11.5px] text-muted">{active.from}–{active.to} · {teacherName(active.teacherId)} · Salle {active.room}</p></div>
                  </div>
                  <div className="flex items-center gap-1.5 ml-auto">
                    <Badge tone="success">{counts.present} présents</Badge>
                    {counts.late > 0 && <Badge tone="warning">{counts.late} retards</Badge>}
                    <Badge tone="danger">{counts.absent} absents</Badge>
                    {counts.none > 0 && <Badge tone="neutral">{counts.none} non marqués</Badge>}
                  </div>
                </div>
                <div className="flex items-center gap-2 px-4 py-2.5 border-t border-border bg-surface2">
                  <Button variant="soft" size="sm" icon="check" onClick={allPresent}>Tout présent</Button>
                  <span className="text-[12px] text-muted">Astuce : cliquez une carte pour cycler P → R → A</span>
                  <div className="flex-1" />
                  <Button variant="primary" size="sm" icon={saved ? 'check' : 'save'} onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 1800); }}>{saved ? 'Enregistré' : 'Enregistrer l\'appel'}</Button>
                </div>
              </Card>
            </div>

            {/* student grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {roster.map((s) => {
                const mark = marks[s.id];
                const tone = mark === 'present' ? 'success' : mark === 'absent' ? 'danger' : mark === 'late' ? 'warning' : null;
                return (
                  <div key={s.id} className="card flex items-center gap-3 px-3.5 py-2.5 transition-all"
                    style={tone ? { borderColor: `color-mix(in oklab, var(--c-${tone}) 45%, var(--c-border))`, background: `color-mix(in oklab, var(--c-${tone}) 6%, var(--c-surface))` } : {}}>
                    <Avatar name={`${s.first} ${s.last}`} color={s.color} size={36} />
                    <div className="flex-1 min-w-0">
                      <p className="text-[13.5px] font-medium text-fg truncate">{s.first} {s.last}</p>
                      <p className="text-[11px] text-subtle mono">{s.matricule}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      {MARK_BTN.map((b) => {
                        const on = mark === b.v;
                        return (
                          <button key={b.v} onClick={() => set(s.id, b.v)} title={b.label} aria-label={b.label}
                            className="w-8 h-8 rounded-[var(--r-sm)] inline-flex items-center justify-center transition-all border focus-ring"
                            style={on ? { background: `var(--c-${b.tone})`, color: '#fff', borderColor: `var(--c-${b.tone})` } : { background: 'var(--c-surface)', color: 'var(--c-subtle)', borderColor: 'var(--c-border)' }}>
                            <Icon name={b.icon} size={15} strokeWidth={2.4} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </PageBody>
    </Page>
  );
}

/* ---- Mobile-optimized attendance (shown in the responsive demo) ---- */
function AttendanceMobile() {
  const active = TODAY_SESSIONS.find((s) => s.id === 'ts4');
  const subj = subjectById(active.subjectId);
  const roster = rosterFor(active.subjectId, active.group);
  const [marks, setMarks] = useAttState(() => { const m = {}; roster.forEach((s, i) => m[s.id] = i % 6 === 0 ? 'absent' : 'present'); return m; });
  const present = roster.filter((s) => marks[s.id] === 'present').length;
  const cycle = (id) => setMarks((m) => ({ ...m, [id]: m[id] === 'present' ? 'absent' : m[id] === 'absent' ? 'late' : 'present' }));
  return (
    <div className="h-full flex flex-col bg-bg">
      <div className="flex items-center gap-2.5 px-4 h-14 bg-surface border-b border-border flex-shrink-0">
        <button className="btn btn-ghost btn-icon btn-sm -ml-1.5"><Icon name="arrow-left" size={19} /></button>
        <div className="min-w-0"><p className="text-[14px] font-semibold truncate">{subj.name} · {active.group}</p><p className="text-[11px] text-muted">{active.from}–{active.to} · {active.room}</p></div>
      </div>
      <div className="px-4 py-2.5 bg-surface2 border-b border-border flex items-center gap-2 flex-shrink-0">
        <Badge tone="success">{present} présents</Badge><Badge tone="danger">{roster.length - present} absents</Badge>
        <button className="btn btn-soft btn-sm ml-auto"><Icon name="check" size={14} />Tout présent</button>
      </div>
      <div className="flex-1 overflow-y-auto divide-y divide-[var(--c-border)]">
        {roster.map((s) => { const mark = marks[s.id]; const tone = mark === 'present' ? 'success' : mark === 'absent' ? 'danger' : 'warning';
          return (
            <button key={s.id} onClick={() => cycle(s.id)} className="w-full flex items-center gap-3 px-4 py-3 bg-surface text-left active:bg-surface2">
              <Avatar name={`${s.first} ${s.last}`} color={s.color} size={38} />
              <div className="flex-1 min-w-0"><p className="text-[14px] font-medium truncate">{s.first} {s.last}</p><p className="text-[11.5px] text-subtle mono">{s.matricule}</p></div>
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-full flex-shrink-0" style={{ background: `var(--c-${tone})`, color: '#fff' }}><Icon name={mark === 'present' ? 'check' : mark === 'absent' ? 'x' : 'clock'} size={20} strokeWidth={2.6} /></span>
            </button>
          ); })}
      </div>
      <div className="p-3 bg-surface border-t border-border flex-shrink-0"><button className="btn btn-primary btn-lg w-full"><Icon name="save" size={17} />Enregistrer l'appel</button></div>
    </div>
  );
}

Object.assign(window, { AttendanceScreen, AttendanceMobile });
