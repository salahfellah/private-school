/* ============================================================
   SCOLARIS — shared page layout + Dashboard (Tableau de bord)
   ============================================================ */
const { useState: useDashState, useEffect: useDashEffect } = React;

/* Shared layout primitives (global) */
function Page({ children }) {
  return <div className="flex flex-col h-full min-h-0">{children}</div>;
}
function PageHeader({ title, subtitle, breadcrumb, tabs, children }) {
  return (
    <header className="flex-shrink-0 border-b border-border bg-surface px-5 sm:px-7 pt-4 sm:pt-5" style={{ paddingBottom: tabs ? 0 : undefined }}>
      <div className={`flex items-start justify-between gap-4 flex-wrap ${tabs ? 'pb-3' : 'pb-4'}`}>
        <div className="min-w-0">
          {breadcrumb && <div className="flex items-center gap-1.5 text-[12px] text-subtle mb-1.5">{breadcrumb}</div>}
          <h1 className="text-[21px] sm:text-[23px] font-semibold text-fg tracking-[-0.01em]">{title}</h1>
          {subtitle && <p className="text-[13px] text-muted mt-0.5">{subtitle}</p>}
        </div>
        {children && <div className="flex items-center gap-2 flex-wrap">{children}</div>}
      </div>
      {tabs}
    </header>
  );
}
function PageBody({ children, className = '' }) {
  return <div className={`flex-1 overflow-y-auto px-5 sm:px-7 py-5 sm:py-6 ${className}`}><div className="max-w-[1320px] mx-auto">{children}</div></div>;
}

const SESSION_STATUS = {
  done: { tone: 'success', label: 'Terminée', icon: 'check' },
  ongoing: { tone: 'primary', label: 'En cours', icon: 'activity' },
  upcoming: { tone: 'neutral', label: 'À venir', icon: 'clock' },
};

function Dashboard({ onNavigate }) {
  const now = new Date('2026-06-11T10:15:00');
  const dateLabel = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const done = TODAY_SESSIONS.filter((s) => s.status === 'done').length;

  return (
    <Page>
      <PageHeader title="Tableau de bord" subtitle={dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)}>
        <Button variant="secondary" icon="clipboard-check" onClick={() => onNavigate('attendance')}>Présence</Button>
        <Button variant="primary" icon="user-plus" onClick={() => { onNavigate('students'); setTimeout(() => fireCmd('add-student'), 80); }}>Nouvel élève</Button>
      </PageHeader>
      <PageBody>
        {/* KPI row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <KpiCard label="Élèves actifs" value={KPI.students} delta="+3" deltaUp foot="ce mois" icon="users" spark={[18, 20, 19, 22, 24, 25, 26, 28]} />
          <KpiCard label="Encaissé (juin)" value={money(KPI.collectedMonth)} delta="47%" deltaUp foot={`sur ${moneyK(KPI.billedMonth)}`} icon="wallet" sparkColor="var(--c-success)" spark={[40, 46, 51, 44, 52, 55, 57, 60]} />
          <KpiCard label="Impayés" value={KPI.unpaid + KPI.partial} delta="à relancer" foot={money(KPI.outstanding)} icon="alert-circle" sparkColor="var(--c-danger)" spark={[12, 10, 11, 9, 13, 12, 14, 11]} />
          <KpiCard label="Taux de présence" value={`${KPI.attendanceRate}%`} delta="+1.4 pts" deltaUp foot="7 derniers jours" icon="clipboard-check" sparkColor="var(--c-success)" spark={[88, 90, 89, 91, 90, 92, 91, 92]} />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mt-4">
          {/* Today's planning */}
          <div className="xl:col-span-2">
            <Card pad={false} className="overflow-hidden h-full">
              <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-border">
                <div className="flex items-center gap-2.5">
                  <h3 className="text-[15px] font-semibold text-fg">Planning du jour</h3>
                  <Badge tone="neutral">{done}/{TODAY_SESSIONS.length} terminées</Badge>
                </div>
                <Button variant="ghost" size="sm" iconRight="arrow-right" onClick={() => onNavigate('schedule')}>Emploi du temps</Button>
              </div>
              <div className="divide-y divide-[var(--c-border)]">
                {TODAY_SESSIONS.map((s) => {
                  const subj = subjectById(s.subjectId);
                  const st = SESSION_STATUS[s.status];
                  return (
                    <div key={s.id} className="flex items-center gap-4 px-5 py-3 hover:bg-surface2 transition-colors group">
                      <div className="flex flex-col items-center w-[52px] flex-shrink-0">
                        <span className="text-[13px] font-semibold text-fg tnum">{s.from}</span>
                        <span className="text-[11px] text-subtle tnum">{s.to}</span>
                      </div>
                      <span className="w-1 self-stretch rounded-full flex-shrink-0 my-0.5" style={{ background: s.status === 'upcoming' ? 'var(--c-border-strong)' : subj.color || 'var(--c-primary)' }} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-[6px] text-[10px] font-bold flex-shrink-0" style={{ background: `color-mix(in oklab, ${subj.color} 16%, var(--c-surface))`, color: subj.color }}>{subj.code}</span>
                          <p className="text-[13.5px] font-semibold text-fg truncate">{subj.name}</p>
                          <Badge tone="neutral" className="hidden sm:inline-flex">{s.group}</Badge>
                        </div>
                        <p className="text-[12px] text-muted mt-0.5 truncate">{teacherName(s.teacherId)} · Salle {s.room}</p>
                      </div>
                      <div className="hidden sm:flex flex-col items-end gap-1 w-[110px] flex-shrink-0">
                        {s.status !== 'upcoming' ? (
                          <><span className="text-[12px] text-muted tnum">{s.present}/{s.total} présents</span><Progress value={s.present} max={s.total} tone={s.status === 'done' ? 'success' : 'primary'} height={5} /></>
                        ) : s.alerts > 0 ? (
                          <span className="badge badge-warning badge-dot">{s.alerts} à risque</span>
                        ) : <span className="text-[12px] text-subtle">{s.total} inscrits</span>}
                      </div>
                      <span className={`badge badge-${st.tone} flex-shrink-0 ${s.status === 'ongoing' ? 'badge-dot' : ''}`}>
                        {s.status !== 'ongoing' && <Icon name={st.icon} size={12} />}{st.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Right column */}
          <div className="flex flex-col gap-4">
            {/* Alerts */}
            <Card pad={false} className="overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-border">
                <div className="flex items-center gap-2"><Icon name="alert-circle" size={16} className="text-danger" /><h3 className="text-[15px] font-semibold text-fg">Alertes élèves</h3></div>
                <Badge tone="danger">{ALERT_STUDENTS.length}</Badge>
              </div>
              <div className="divide-y divide-[var(--c-border)]">
                {ALERT_STUDENTS.map((a) => (
                  <button key={a.id} onClick={() => onNavigate('student')} className="w-full flex items-center gap-3 px-5 py-2.5 hover:bg-surface2 transition-colors text-left">
                    <Icon name={a.severity === 'danger' ? 'alert-circle' : 'alert-triangle'} size={16} className={a.severity === 'danger' ? 'text-danger flex-shrink-0' : 'text-warning flex-shrink-0'} />
                    <div className="flex-1 min-w-0"><p className="text-[13px] font-medium text-fg truncate">{a.name}</p><p className="text-[11.5px] text-muted truncate">{a.reason} · {a.subject}</p></div>
                    <Icon name="chevron-right" size={15} className="text-subtle flex-shrink-0" />
                  </button>
                ))}
              </div>
            </Card>

            {/* Mini revenue */}
            <Card>
              <SectionTitle title="Encaissements" subtitle="6 derniers mois" />
              <div className="flex items-end justify-between gap-1.5 h-[78px] mt-1">
                {REVENUE_12M.slice(-6).map((m, i, arr) => {
                  const max = Math.max(...arr.map((x) => x.billed));
                  return (
                    <div key={m.m} className="flex-1 flex flex-col items-center gap-1.5">
                      <div className="w-full flex flex-col justify-end items-stretch gap-0.5 h-[60px]">
                        <div className="rounded-t-[3px]" style={{ height: `${(m.collected / max) * 100}%`, background: 'var(--c-primary)' }} title={money(m.collected)} />
                      </div>
                      <span className="text-[10.5px] text-subtle">{m.m}</span>
                    </div>
                  );
                })}
              </div>
              <button onClick={() => onNavigate('finance')} className="w-full mt-3 text-[12.5px] font-medium text-on-tint hover:underline flex items-center justify-center gap-1">Voir la finance <Icon name="arrow-right" size={13} /></button>
            </Card>
          </div>
        </div>

        {/* Activity feed */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
          <Card className="lg:col-span-2" pad={false}>
            <div className="px-5 py-3.5 border-b border-border"><h3 className="text-[15px] font-semibold text-fg flex items-center gap-2"><Icon name="activity" size={16} className="text-muted" />Activité récente</h3></div>
            <div className="divide-y divide-[var(--c-border)]">
              {NOTIFICATIONS.slice(0, 5).map((n) => (
                <div key={n.id} className="flex items-start gap-3 px-5 py-3">
                  <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full flex-shrink-0 badge-${NOTIF_TONE[n.tone]}`} style={{ borderRadius: 99 }}><Icon name={n.icon} size={14} /></span>
                  <div className="flex-1 min-w-0"><p className="text-[13px] text-fg"><span className="font-semibold">{n.title}</span> — {n.body}</p><p className="text-[11.5px] text-subtle mt-0.5">{n.time}</p></div>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <SectionTitle title="Occupation des salles" subtitle="En ce moment" />
            <div className="flex flex-col gap-3 mt-1">
              {[['Salles occupées', ROOMS.filter((r) => r.status === 'occupied').length, ROOMS.length, 'primary'], ['Capacité utilisée', 178, 296, 'success'], ['Enseignants présents', 4, TEACHERS.length, 'info']].map(([l, v, m, tone]) => (
                <div key={l}>
                  <div className="flex items-center justify-between mb-1.5"><span className="text-[12.5px] text-muted">{l}</span><span className="text-[12.5px] font-semibold text-fg tnum">{v}/{m}</span></div>
                  <Progress value={v} max={m} tone={tone} />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </PageBody>
    </Page>
  );
}

Object.assign(window, { Page, PageHeader, PageBody, Dashboard, SESSION_STATUS });
