/* ============================================================
   SCOLARIS — Élèves (table, filters, bulk, saved views) + Profil 360°
   ============================================================ */
const { useState: useStuState, useMemo: useStuMemo, useEffect: useStuEffect } = React;

const SAVED_VIEWS = [
  { id: 'all', label: 'Tous les élèves', icon: 'users' },
  { id: 'unpaid', label: 'Impayés', icon: 'alert-circle', filter: (s) => s.paymentStatus === 'unpaid' },
  { id: 'partial', label: 'Paiement partiel', icon: 'wallet', filter: (s) => s.paymentStatus === 'partial' },
  { id: 'low', label: 'Séances épuisées', icon: 'clock', filter: (s) => s.enrollments.some((e) => e.sessionsLeft <= 1) },
  { id: 'new', label: 'Nouveaux (nov.)', icon: 'sparkles', filter: (s) => s.joined === '11/2025' },
];

function AddStudentModal({ open, onClose, student }) {
  const isEdit = !!student;
  const preGroups = () => (student ? student.enrollments.map((e) => `${subjectById(e.subjectId).code}·${e.group}`) : []);
  const [groups, setGroups] = useStuState(preGroups());
  const toggle = (g) => setGroups((s) => s.includes(g) ? s.filter((x) => x !== g) : [...s, g]);
  useStuEffect(() => { if (open) setGroups(preGroups()); }, [open, student]);
  return (
    <Modal open={open} onClose={onClose} icon={isEdit ? 'edit' : 'user-plus'} title={isEdit ? "Modifier l'élève" : 'Nouvel élève'} subtitle={isEdit ? `${student.first} ${student.last} · ${student.matricule}` : 'Inscription en quelques secondes'} size="lg"
      footer={<><Button variant="ghost" onClick={onClose}>Annuler</Button><Button variant="primary" icon="check" onClick={onClose}>{isEdit ? 'Enregistrer' : "Inscrire l'élève"}</Button></>}>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Prénom" required><input className="field focus-ring" defaultValue={student && student.first} placeholder="Yassine" /></FormField>
        <FormField label="Nom" required><input className="field focus-ring" defaultValue={student && student.last} placeholder="Belkadi" /></FormField>
        <FormField label="Niveau" required><select className="field focus-ring" defaultValue={student && student.level}><option>1AS</option><option>2AS</option><option>3AS</option></select></FormField>
        <FormField label="Téléphone parent"><input className="field focus-ring" defaultValue={student && student.phone} placeholder="0661 00 00 00" /></FormField>
      </div>
      <FormField label="Inscrire aux groupes" hint="Sélectionnez un ou plusieurs groupes — les frais mensuels se cumulent automatiquement.">
        <div className="flex flex-wrap gap-2 mt-0.5">
          {SUBJECTS.flatMap((s) => s.groups.map((g) => ({ key: `${s.code}·${g.name}`, color: s.color, fee: s.fee }))).map((g) => (
            <button key={g.key} onClick={() => toggle(g.key)} data-on={groups.includes(g.key) ? '1' : '0'}
              className="px-3 py-1.5 rounded-[var(--r-pill)] text-[12.5px] font-medium border transition-colors" style={groups.includes(g.key) ? { background: 'var(--c-primary)', color: 'var(--c-primary-fg)', borderColor: 'var(--c-primary)' } : { background: 'var(--c-surface)', color: 'var(--c-muted)', borderColor: 'var(--c-border-strong)' }}>
              {g.key}
            </button>
          ))}
        </div>
      </FormField>
      {groups.length > 0 && (
        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-[var(--r-md)] bg-primary-weak">
          <span className="text-[13px] text-on-tint">{groups.length} groupe{groups.length > 1 ? 's' : ''} · frais mensuel</span>
          <span className="text-[15px] font-semibold text-on-tint tnum">{money(groups.length * 13000)}</span>
        </div>
      )}
    </Modal>
  );
}

function StudentsScreen({ onNavigate }) {
  const [view, setView] = useStuState('all');
  const [q, setQ] = useStuState('');
  const [level, setLevel] = useStuState('all');
  const [addOpen, setAddOpen] = useStuState(false);
  const [editStudent, setEditStudent] = useStuState(null);
  const [delStudent, setDelStudent] = useStuState(null);

  useStuEffect(() => {
    const h = (e) => { if (e.detail.name === 'add-student') setAddOpen(true); };
    window.addEventListener('scolaris:cmd', h);
    return () => window.removeEventListener('scolaris:cmd', h);
  }, []);

  const curView = SAVED_VIEWS.find((v) => v.id === view);
  const rows = useStuMemo(() => STUDENTS.filter((s) => {
    if (curView.filter && !curView.filter(s)) return false;
    if (level !== 'all' && s.level !== level) return false;
    if (q.trim()) { const t = q.toLowerCase(); return (s.first + ' ' + s.last + ' ' + s.matricule).toLowerCase().includes(t); }
    return true;
  }), [view, q, level]);

  const columns = [
    { key: 'name', label: 'Élève', sortable: true, sortAccessor: (s) => s.last, render: (_, s) => (
      <div className="flex items-center gap-2.5">
        <Avatar name={`${s.first} ${s.last}`} color={s.color} size={32} />
        <div className="min-w-0"><p className="text-[13.5px] font-medium text-fg truncate">{s.first} {s.last}</p><p className="text-[11.5px] text-subtle mono">{s.matricule}</p></div>
      </div>
    ) },
    { key: 'level', label: 'Niveau', width: 80, sortable: true, render: (v) => <Badge tone="neutral">{v}</Badge> },
    { key: 'enrollments', label: 'Groupes', render: (en) => (
      <div className="flex flex-wrap gap-1">
        {en.slice(0, 3).map((e, i) => { const subj = subjectById(e.subjectId); return <span key={i} className="inline-flex items-center text-[11px] font-medium px-1.5 py-0.5 rounded-[5px]" style={{ background: `color-mix(in oklab, ${subj.color} 14%, var(--c-surface))`, color: subj.color }}>{subj.code}·{e.group}</span>; })}
        {en.length > 3 && <span className="text-[11px] text-subtle">+{en.length - 3}</span>}
      </div>
    ) },
    { key: 'monthlyTotal', label: 'Frais / mois', width: 110, align: 'right', sortable: true, cellClass: 'tnum text-muted', render: (v) => money(v) },
    { key: 'paymentStatus', label: 'Paiement', width: 110, sortable: true, render: (v) => <PaymentBadge status={v} /> },
    { key: '_act', label: '', width: 44, align: 'right', render: (_, s) => (
      <div onClick={(e) => e.stopPropagation()}>
        <Menu trigger={<button className="btn btn-ghost btn-icon btn-sm"><Icon name="more-horizontal" size={17} /></button>} items={[
          { icon: 'eye', label: 'Voir le profil', onClick: () => onNavigate('student') },
          { icon: 'edit', label: 'Modifier', onClick: () => setEditStudent(s) },
          { icon: 'wallet', label: 'Encaisser', onClick: () => onNavigate('finance') },
          { icon: 'send', label: 'Relancer' }, { divider: true }, { icon: 'trash', label: 'Désinscrire', danger: true, onClick: () => setDelStudent(s) },
        ]} />
      </div>
    ) },
  ];

  return (
    <Page>
      <PageHeader title="Élèves" subtitle={`${STUDENTS.length} élèves inscrits · ${KPI.activeGroups} groupes actifs`}>
        <Button variant="secondary" icon="download">Exporter</Button>
        <Button variant="primary" icon="user-plus" onClick={() => setAddOpen(true)}>Nouvel élève</Button>
      </PageHeader>
      <PageBody>
        <div className="flex flex-col lg:flex-row gap-5">
          {/* Saved views rail */}
          <aside className="lg:w-[210px] flex-shrink-0">
            <p className="nav-sect !mt-0 !px-2">Vues enregistrées</p>
            <div className="flex lg:flex-col gap-1 overflow-x-auto pb-1">
              {SAVED_VIEWS.map((v) => {
                const count = v.filter ? STUDENTS.filter(v.filter).length : STUDENTS.length;
                return (
                  <button key={v.id} onClick={() => setView(v.id)} data-active={view === v.id ? '1' : '0'} className="nav-item focus-ring flex-shrink-0">
                    <Icon name={v.icon} size={16} className="nav-ico text-muted" /><span className="flex-1 truncate">{v.label}</span>
                    <span className="text-[11px] font-semibold text-subtle tnum">{count}</span>
                  </button>
                );
              })}
              <button className="nav-item focus-ring text-subtle flex-shrink-0"><Icon name="plus" size={15} /><span>Nouvelle vue</span></button>
            </div>
          </aside>

          <div className="flex-1 min-w-0">
            {/* Toolbar */}
            <div className="flex items-center gap-2.5 mb-3.5 flex-wrap">
              <SearchInput value={q} onChange={setQ} placeholder="Nom ou matricule…" className="w-full sm:w-[280px]" />
              <Segmented options={[{ value: 'all', label: 'Tous' }, { value: '1AS', label: '1AS' }, { value: '2AS', label: '2AS' }, { value: '3AS', label: '3AS' }]} value={level} onChange={setLevel} />
              <Button variant="secondary" size="" icon="filter">Filtres</Button>
              <div className="flex-1" />
              <span className="text-[12.5px] text-muted hidden sm:block">{rows.length} résultat{rows.length > 1 ? 's' : ''}</span>
            </div>

            <DataTable columns={columns} data={rows} selectable onRowClick={() => onNavigate('student')}
              bulkActions={<><Button variant="secondary" size="sm" icon="send">Relancer</Button><Button variant="secondary" size="sm" icon="arrow-right-left">Changer de groupe</Button><Button variant="secondary" size="sm" icon="download">Exporter</Button></>}
              emptyLabel="Aucun élève ne correspond à ces critères." />
          </div>
        </div>
      </PageBody>
      <AddStudentModal open={addOpen} onClose={() => setAddOpen(false)} />
      <AddStudentModal open={!!editStudent} onClose={() => setEditStudent(null)} student={editStudent} />
      <ConfirmDialog open={!!delStudent} onClose={() => setDelStudent(null)} title="Désinscrire l'élève ?" confirmLabel="Désinscrire"
        body={delStudent ? `${delStudent.first} ${delStudent.last} (${delStudent.matricule}) sera retiré de tous ses groupes. L'historique de paiement sera conservé.` : ''} />
    </Page>
  );
}

/* ---------------- 360° PROFILE ---------------- */
function StudentProfile({ onNavigate }) {
  const s = FEATURED;
  const [tab, setTab] = useStuState('overview');
  const [editOpen, setEditOpen] = useStuState(false);
  const [relanceOpen, setRelanceOpen] = useStuState(false);
  const presentCount = FEATURED_ATTENDANCE.filter((a) => a.present).length;
  const attRate = Math.round((presentCount / FEATURED_ATTENDANCE.length) * 100);

  const tabs = [
    { id: 'overview', label: 'Aperçu', icon: 'layout-grid' },
    { id: 'payments', label: 'Paiements', icon: 'wallet', count: FEATURED_PAYMENTS.length },
    { id: 'attendance', label: 'Présence', icon: 'clipboard-check' },
    { id: 'timeline', label: 'Historique', icon: 'history' },
  ];

  return (
    <Page>
      <PageHeader
        breadcrumb={<><button className="hover:text-fg transition-colors" onClick={() => onNavigate('students')}>Élèves</button><Icon name="chevron-right" size={13} /><span className="text-fg">{s.first} {s.last}</span></>}
        title={`${s.first} ${s.last}`} subtitle={`${s.matricule} · ${s.level} · inscrit depuis ${s.joined}`}>
        <Button variant="secondary" icon="send" onClick={() => setRelanceOpen(true)}>Relancer</Button>
        <Button variant="secondary" icon="edit" onClick={() => setEditOpen(true)}>Modifier</Button>
        <Button variant="primary" icon="wallet" onClick={() => onNavigate('finance')}>Encaisser</Button>
      </PageHeader>
      <PageBody>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Identity card */}
          <Card className="lg:col-span-1 h-fit">
            <div className="flex items-center gap-3.5">
              <Avatar name={`${s.first} ${s.last}`} color={s.color} size={56} />
              <div className="min-w-0"><p className="text-[17px] font-semibold text-fg">{s.first} {s.last}</p><p className="text-[12.5px] text-muted mono">{s.matricule}</p><div className="mt-1.5"><PaymentBadge status={s.paymentStatus} /></div></div>
            </div>
            <div className="divider my-4" />
            <div className="flex flex-col gap-2.5">
              <InfoChip icon="mail">{s.email}</InfoChip>
              <InfoChip icon="phone">{s.phone}</InfoChip>
              <InfoChip icon="graduation-cap">Niveau {s.level}</InfoChip>
              <InfoChip icon="calendar">Inscrit en {s.joined}</InfoChip>
            </div>
            <div className="divider my-4" />
            <p className="label mb-2">Groupes inscrits</p>
            <div className="flex flex-col gap-2">
              {s.enrollments.map((e, i) => { const subj = subjectById(e.subjectId); return (
                <div key={i} className="flex items-center gap-2.5 p-2 rounded-[var(--r-md)] bg-surface2">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-[6px] text-[10px] font-bold flex-shrink-0" style={{ background: `color-mix(in oklab, ${subj.color} 16%, var(--c-surface))`, color: subj.color }}>{subj.code}</span>
                  <div className="flex-1 min-w-0"><p className="text-[12.5px] font-medium text-fg">{subj.name}</p><p className="text-[11px] text-subtle">Groupe {e.group} · {money(e.fee)}/mois</p></div>
                  <Badge tone={e.sessionsLeft <= 1 ? 'danger' : e.sessionsLeft <= 2 ? 'warning' : 'neutral'}>{e.sessionsLeft} séances</Badge>
                </div>
              ); })}
            </div>
          </Card>

          {/* Main */}
          <div className="lg:col-span-2">
            <div className="mb-4"><Tabs tabs={tabs} value={tab} onChange={setTab} /></div>

            {tab === 'overview' && (
              <div className="flex flex-col gap-4 animate-fade">
                <div className="grid grid-cols-3 gap-3.5">
                  <KpiCard label="Total mensuel" value={money(s.monthlyTotal)} icon="wallet" />
                  <KpiCard label="Reste à payer" value={money(s.outstanding)} icon="alert-circle" sparkColor="var(--c-danger)" />
                  <KpiCard label="Présence" value={`${attRate}%`} icon="clipboard-check" sparkColor="var(--c-success)" />
                </div>
                <Card>
                  <SectionTitle title="Solde du compte" subtitle="Mois en cours" />
                  <div className="flex items-center justify-between mb-2"><span className="text-[13px] text-muted">Payé {money(s.paid)}</span><span className="text-[13px] text-muted">sur {money(s.monthlyTotal)}</span></div>
                  <Progress value={s.paid} max={s.monthlyTotal} tone={s.paymentStatus === 'ok' ? 'success' : 'warning'} height={9} />
                </Card>
                <Card pad={false}>
                  <div className="px-5 py-3.5 border-b border-border flex items-center justify-between"><h3 className="text-[15px] font-semibold text-fg">Derniers paiements</h3><button onClick={() => setTab('payments')} className="text-[12.5px] font-medium text-on-tint hover:underline">Tout voir</button></div>
                  <div className="divide-y divide-[var(--c-border)]">
                    {FEATURED_PAYMENTS.slice(0, 3).map((p) => (
                      <div key={p.id} className="flex items-center gap-3 px-5 py-2.5">
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-success-weak text-success flex-shrink-0"><Icon name="check" size={15} /></span>
                        <div className="flex-1 min-w-0"><p className="text-[13px] font-medium text-fg">{p.subject}</p><p className="text-[11.5px] text-subtle">{p.date} · {p.method}</p></div>
                        <span className="text-[13.5px] font-semibold text-fg tnum">{money(p.amount)}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}

            {tab === 'payments' && (
              <Card pad={false} className="animate-fade">
                <table className="tbl">
                  <thead><tr><th>Date</th><th>Matière</th><th>Méthode</th><th style={{ textAlign: 'right' }}>Montant</th><th style={{ width: 90 }}>Statut</th></tr></thead>
                  <tbody>
                    {FEATURED_PAYMENTS.map((p) => (
                      <tr key={p.id}><td className="mono text-muted">{p.date}</td><td className="font-medium">{p.subject}</td><td className="text-muted">{p.method}</td><td className="text-right tnum font-semibold">{money(p.amount)}</td><td><PaymentBadge status={p.status} /></td></tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            )}

            {tab === 'attendance' && (
              <div className="flex flex-col gap-4 animate-fade">
                <div className="grid grid-cols-3 gap-3.5">
                  <KpiCard label="Taux de présence" value={`${attRate}%`} icon="clipboard-check" sparkColor="var(--c-success)" />
                  <KpiCard label="Présences" value={presentCount} icon="check-circle" />
                  <KpiCard label="Absences" value={FEATURED_ATTENDANCE.length - presentCount} icon="x" sparkColor="var(--c-danger)" />
                </div>
                <Card pad={false}>
                  <div className="divide-y divide-[var(--c-border)]">
                    {FEATURED_ATTENDANCE.map((a) => (
                      <div key={a.id} className="flex items-center gap-3 px-5 py-3">
                        <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full flex-shrink-0 ${a.present ? 'bg-success-weak text-success' : 'bg-danger-weak text-danger'}`}><Icon name={a.present ? 'check' : 'x'} size={15} /></span>
                        <div className="flex-1 min-w-0"><p className="text-[13px] font-medium text-fg">{a.subject} · {a.group}</p><p className="text-[11.5px] text-subtle">{a.date}</p></div>
                        <Badge tone={a.present ? 'success' : 'danger'}>{a.present ? 'Présent' : 'Absent'}</Badge>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}

            {tab === 'timeline' && (
              <Card className="animate-fade">
                <div className="flex flex-col gap-0">
                  {[['wallet', 'success', 'Paiement de 15 000 DA', 'Mathématiques · Espèces', '02/06/2026'], ['clipboard-check', 'info', 'Présent en cours', 'Mathématiques M1', '10/06/2026'], ['x', 'danger', 'Absence signalée', 'Physique-Chimie P2', '08/06/2026'], ['user-plus', 'primary', 'Inscription au groupe A1', 'Anglais', '01/06/2026'], ['sparkles', 'neutral', 'Compte créé', 'Inscription initiale', s.joined]].map((t, i, arr) => (
                    <div key={i} className="flex gap-3.5">
                      <div className="flex flex-col items-center"><span className={`inline-flex items-center justify-center w-8 h-8 rounded-full flex-shrink-0 badge-${t[1]}`} style={{ borderRadius: 99 }}><Icon name={t[0]} size={14} /></span>{i < arr.length - 1 && <span className="w-px flex-1 bg-border my-1" />}</div>
                      <div className="pb-5"><p className="text-[13px] font-medium text-fg">{t[2]}</p><p className="text-[12px] text-muted">{t[3]}</p><p className="text-[11px] text-subtle mt-0.5">{t[4]}</p></div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      </PageBody>
      <AddStudentModal open={editOpen} onClose={() => setEditOpen(false)} student={s} />
      <ConfirmDialog open={relanceOpen} onClose={() => setRelanceOpen(false)} danger={false} icon="send" confirmLabel="Envoyer la relance"
        title="Envoyer une relance ?" body={`Un rappel de paiement sera envoyé au parent de ${s.first} ${s.last} par SMS au ${s.phone}.`} />
    </Page>
  );
}

Object.assign(window, { StudentsScreen, StudentProfile });
