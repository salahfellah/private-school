/* ============================================================
   SCOLARIS — Finance (KPIs, area chart, breakdown, payroll, forecast)
   ============================================================ */
const { useState: useFinState, useEffect: useFinEffect } = React;

/* ---- Area + bar combo chart (collected vs billed) ---- */
function RevenueChart({ data }) {
  const W = 720, H = 230, padL = 8, padR = 8, padT = 16, padB = 28;
  const cw = W - padL - padR, ch = H - padT - padB;
  const max = Math.max(...data.map((d) => d.billed)) * 1.08;
  const x = (i) => padL + (i / (data.length - 1)) * cw;
  const y = (v) => padT + ch - (v / max) * ch;
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.collected).toFixed(1)}`).join(' ');
  const area = `${line} L${x(data.length - 1)},${padT + ch} L${padL},${padT + ch} Z`;
  const [hover, setHover] = useFinState(null);

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 230 }} preserveAspectRatio="none"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; const i = Math.round(((px - padL) / cw) * (data.length - 1)); setHover(Math.max(0, Math.min(data.length - 1, i))); }}>
        <defs>
          <linearGradient id="revArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--c-primary)" stopOpacity="0.28" /><stop offset="1" stopColor="var(--c-primary)" stopOpacity="0" /></linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((g) => <line key={g} x1={padL} x2={W - padR} y1={padT + ch * (1 - g)} y2={padT + ch * (1 - g)} stroke="var(--c-border)" strokeWidth="1" strokeDasharray="3 4" />)}
        {/* billed bars (light) */}
        {data.map((d, i) => { const bw = cw / data.length * 0.42; return <rect key={i} x={x(i) - bw / 2} y={y(d.billed)} width={bw} height={padT + ch - y(d.billed)} rx="3" fill="var(--c-surface-3)" />; })}
        <path d={area} fill="url(#revArea)" />
        <path d={line} fill="none" stroke="var(--c-primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((d, i) => <circle key={i} cx={x(i)} cy={y(d.collected)} r={hover === i ? 5 : 3} fill="var(--c-surface)" stroke="var(--c-primary)" strokeWidth="2.5" />)}
        {data.map((d, i) => <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--c-subtle)">{d.m}</text>)}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + ch} stroke="var(--c-primary)" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />}
      </svg>
      {hover != null && (
        <div className="absolute top-2 pointer-events-none card animate-fade" style={{ left: `calc(${(x(hover) / W) * 100}% - 70px)`, padding: '8px 11px', boxShadow: 'var(--shadow-pop)', minWidth: 130 }}>
          <p className="text-[11px] text-subtle mb-1">{data[hover].m} 2026</p>
          <div className="flex items-center gap-2 text-[12px]"><span className="w-2 h-2 rounded-full bg-primary" />Encaissé <span className="ml-auto font-semibold tnum">{money(data[hover].collected)}</span></div>
          <div className="flex items-center gap-2 text-[12px] mt-0.5"><span className="w-2 h-2 rounded-full bg-surface3 ring-1 ring-[var(--c-border-strong)]" />Facturé <span className="ml-auto font-semibold tnum">{money(data[hover].billed)}</span></div>
        </div>
      )}
    </div>
  );
}

/* ---- Donut ---- */
function Donut({ segments, size = 168, thickness = 26 }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = (size - thickness) / 2, cx = size / 2, cy = size / 2, C = 2 * Math.PI * r;
  let acc = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--c-surface-3)" strokeWidth={thickness} />
      {segments.map((s, i) => { const frac = s.value / total; const dash = frac * C; const off = -acc * C; acc += frac; return (
        <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color} strokeWidth={thickness} strokeDasharray={`${dash} ${C - dash}`} strokeDashoffset={off} transform={`rotate(-90 ${cx} ${cy})`} strokeLinecap="butt" />
      ); })}
      <text x={cx} y={cy - 4} textAnchor="middle" fontSize="22" fontWeight="600" fill="var(--c-fg)">{moneyK(total)}</text>
      <text x={cx} y={cy + 15} textAnchor="middle" fontSize="11" fill="var(--c-subtle)">total DA</text>
    </svg>
  );
}

function AddPaymentModal({ open, onClose }) {
  const [amount, setAmount] = useFinState('15000');
  return (
    <Modal open={open} onClose={onClose} icon="wallet" title="Enregistrer un paiement" subtitle="Encaissement rapide"
      footer={<><Button variant="ghost" onClick={onClose}>Annuler</Button><Button variant="primary" icon="check" onClick={onClose}>Valider {money(Number(amount) || 0)}</Button></>}>
      <FormField label="Élève" required><select className="field focus-ring">{STUDENTS.slice(0, 12).map((s) => <option key={s.id}>{s.first} {s.last} — {s.matricule}</option>)}</select></FormField>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Matière"><select className="field focus-ring">{SUBJECTS.map((s) => <option key={s.id}>{s.name}</option>)}</select></FormField>
        <FormField label="Méthode"><select className="field focus-ring"><option>Espèces</option><option>Chèque</option><option>Versement</option><option>Carte</option></select></FormField>
      </div>
      <FormField label="Montant (DA)" required><input className="field focus-ring tnum" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} /></FormField>
      <div className="flex gap-2">{['10000', '13000', '15000', '18000'].map((a) => <button key={a} onClick={() => setAmount(a)} className="btn btn-secondary btn-sm flex-1">{fmtInt(Number(a))}</button>)}</div>
    </Modal>
  );
}

function FinanceScreen({ onNavigate }) {
  const [range, setRange] = useFinState('12m');
  const [payOpen, setPayOpen] = useFinState(false);
  const [tab, setTab] = useFinState('overview');
  useFinEffect(() => {
    const h = (e) => { if (e.detail.name === 'add-payment') setPayOpen(true); };
    window.addEventListener('scolaris:cmd', h);
    return () => window.removeEventListener('scolaris:cmd', h);
  }, []);

  const segs = REVENUE_BY_SUBJECT.map((r) => ({ label: subjectById(r.subjectId).name, value: r.revenue, color: subjectById(r.subjectId).color }));
  const totalPayroll = PAYROLL.reduce((s, p) => s + p.salary, 0);

  const payrollCols = [
    { key: 'name', label: 'Enseignant', render: (v, r) => <div className="flex items-center gap-2.5"><Avatar name={v} color={r.color} size={30} /><div><p className="text-[13px] font-medium text-fg">{v}</p><p className="text-[11.5px] text-subtle">{r.specialty}</p></div></div> },
    { key: 'students', label: 'Élèves', width: 80, align: 'right', sortable: true, cellClass: 'tnum text-muted' },
    { key: 'sessions', label: 'Séances/mois', width: 110, align: 'right', sortable: true, cellClass: 'tnum text-muted' },
    { key: 'salary', label: 'Salaire estimé', width: 140, align: 'right', sortable: true, cellClass: 'tnum font-semibold', render: (v) => money(v) },
    { key: '_a', label: '', width: 90, align: 'right', render: () => <Button variant="soft" size="sm" icon="send">Payer</Button> },
  ];

  return (
    <Page>
      <PageHeader title="Finance" subtitle="Encaissements, créances et paie — juin 2026"
        tabs={<Tabs tabs={[{ id: 'overview', label: 'Vue d\'ensemble', icon: 'bar-chart' }, { id: 'payroll', label: 'Paie enseignants', icon: 'graduation-cap' }, { id: 'forecast', label: 'Prévisions', icon: 'trending-up' }]} value={tab} onChange={setTab} />}>
        <Button variant="secondary" icon="download">Rapport</Button>
        <Button variant="primary" icon="plus" onClick={() => setPayOpen(true)}>Encaisser</Button>
      </PageHeader>
      <PageBody>
        {tab === 'overview' && (
          <div className="animate-fade">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
              <KpiCard label="Encaissé (juin)" value={money(KPI.collectedMonth)} delta="+12%" deltaUp icon="circle-dollar" sparkColor="var(--c-success)" spark={[40, 46, 51, 44, 52, 55, 57, 60]} foot="vs mai" />
              <KpiCard label="Facturé (juin)" value={money(KPI.billedMonth)} delta="+3%" deltaUp icon="receipt" foot="prévu" />
              <KpiCard label="Créances" value={money(KPI.outstanding)} delta={`${KPI.unpaid + KPI.partial} élèves`} icon="alert-circle" sparkColor="var(--c-danger)" />
              <KpiCard label="Taux de recouvrement" value="47%" delta="en cours" icon="trending-up" sparkColor="var(--c-primary)" foot="mois en cours" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
              <Card className="lg:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <SectionTitle title="Encaissé vs facturé" subtitle="Évolution sur 10 mois" />
                  <Segmented size="sm" options={[{ value: '6m', label: '6M' }, { value: '12m', label: '12M' }, { value: 'all', label: 'Année' }]} value={range} onChange={setRange} />
                </div>
                <RevenueChart data={range === '6m' ? REVENUE_12M.slice(-6) : REVENUE_12M} />
                <div className="flex items-center gap-5 mt-2 pt-3 border-t border-border">
                  <span className="flex items-center gap-2 text-[12.5px] text-muted"><span className="w-2.5 h-2.5 rounded-full bg-primary" />Encaissé</span>
                  <span className="flex items-center gap-2 text-[12.5px] text-muted"><span className="w-2.5 h-2.5 rounded-[3px] bg-surface3 ring-1 ring-[var(--c-border-strong)]" />Facturé</span>
                </div>
              </Card>
              <Card>
                <SectionTitle title="Revenus par matière" subtitle="Cumul annuel" />
                <div className="flex justify-center my-3"><Donut segments={segs} /></div>
                <div className="flex flex-col gap-1.5">
                  {segs.map((s) => (
                    <div key={s.label} className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: s.color }} />
                      <span className="text-[12.5px] text-fg flex-1 truncate">{s.label}</span>
                      <span className="text-[12.5px] font-semibold text-muted tnum">{money(s.value)}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Recent transactions */}
            <Card pad={false} className="mt-4">
              <div className="px-5 py-3.5 border-b border-border flex items-center justify-between"><h3 className="text-[15px] font-semibold text-fg">Transactions récentes</h3><Button variant="ghost" size="sm" iconRight="arrow-right">Tout l'historique</Button></div>
              <table className="tbl">
                <thead><tr><th>Élève</th><th>Matière</th><th>Méthode</th><th>Date</th><th style={{ textAlign: 'right' }}>Montant</th><th style={{ width: 90 }}>Statut</th></tr></thead>
                <tbody>
                  {STUDENTS.slice(0, 7).map((st, i) => { const e = st.enrollments[0]; const subj = subjectById(e.subjectId); return (
                    <tr key={st.id}>
                      <td><div className="flex items-center gap-2.5"><Avatar name={`${st.first} ${st.last}`} color={st.color} size={28} /><span className="font-medium">{st.first} {st.last}</span></div></td>
                      <td className="text-muted">{subj.name}</td>
                      <td className="text-muted">{['Espèces', 'Chèque', 'Versement'][i % 3]}</td>
                      <td className="mono text-subtle">{`0${(i % 9) + 1}/06/2026`}</td>
                      <td className="text-right tnum font-semibold">{money(e.fee)}</td>
                      <td><PaymentBadge status={st.paymentStatus} /></td>
                    </tr>
                  ); })}
                </tbody>
              </table>
            </Card>
          </div>
        )}

        {tab === 'payroll' && (
          <div className="animate-fade">
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
              <KpiCard label="Masse salariale (juin)" value={money(totalPayroll)} icon="wallet" foot={`${TEACHERS.length} enseignants`} />
              <KpiCard label="Coût moyen / enseignant" value={money(Math.round(totalPayroll / TEACHERS.length))} icon="user" />
              <KpiCard label="Marge brute" value={money(KPI.collectedMonth * 3.4 - totalPayroll)} delta="estimée" deltaUp icon="trending-up" sparkColor="var(--c-success)" />
            </div>
            <DataTable columns={payrollCols} data={PAYROLL} />
          </div>
        )}

        {tab === 'forecast' && (
          <div className="animate-fade">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="lg:col-span-2">
                <SectionTitle title="Projection des encaissements" subtitle="Si le taux de recouvrement se maintient à 90%" />
                <RevenueChart data={[...REVENUE_12M, { m: 'Jui', collected: 620000, billed: 690000 }, { m: 'Aoû', collected: 580000, billed: 650000 }]} />
                <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-border">
                  {[['Fin d\'année projetée', money(6240000), 'success'], ['Créances à risque', money(KPI.outstanding), 'danger'], ['Croissance trimestrielle', '+8.4%', 'success']].map(([l, v, t]) => (
                    <div key={l}><p className="text-[12px] text-muted">{l}</p><p className={`text-[18px] font-semibold tnum mt-1 text-${t}`}>{v}</p></div>
                  ))}
                </div>
              </Card>
              <Card>
                <SectionTitle title="Scénarios" />
                <div className="flex flex-col gap-3">
                  {[['Optimiste', '95% recouvrement', money(6580000), 'success'], ['Réaliste', '90% recouvrement', money(6240000), 'primary'], ['Prudent', '80% recouvrement', money(5550000), 'warning']].map(([n, d, v, t]) => (
                    <div key={n} className="p-3.5 rounded-[var(--r-md)] border border-border" style={{ borderLeftWidth: 3, borderLeftColor: `var(--c-${t})` }}>
                      <div className="flex items-center justify-between"><span className="text-[13px] font-semibold text-fg">{n}</span><span className={`badge badge-${t}`}>{d}</span></div>
                      <p className="text-[19px] font-semibold tnum mt-1.5 text-fg">{v}</p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        )}
      </PageBody>
      <AddPaymentModal open={payOpen} onClose={() => setPayOpen(false)} />
    </Page>
  );
}

Object.assign(window, { FinanceScreen, RevenueChart, Donut });
