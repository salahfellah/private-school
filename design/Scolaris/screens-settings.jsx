/* ============================================================
   SCOLARIS — Paramètres (settings center)
   ============================================================ */
const { useState: useSetState } = React;

const SETTINGS_NAV = [
  { id: 'general', label: 'Général', icon: 'settings' },
  { id: 'localization', label: 'Langue & région', icon: 'globe' },
  { id: 'notifications', label: 'Notifications', icon: 'bell' },
  { id: 'account', label: 'Compte', icon: 'user' },
  { id: 'security', label: 'Sécurité', icon: 'shield' },
  { id: 'system', label: 'Système', icon: 'database' },
];

function SettingRow({ title, desc, children }) {
  return (
    <div className="flex items-center justify-between gap-6 py-4 border-b border-border last:border-0">
      <div className="min-w-0"><p className="text-[13.5px] font-medium text-fg">{title}</p>{desc && <p className="text-[12.5px] text-muted mt-0.5">{desc}</p>}</div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );
}

function SettingsScreen() {
  const [section, setSection] = useSetState('general');
  const [notif, setNotif] = useSetState({ general: true, attendance: true, payment: true, weekly: false });
  const [lang, setLang] = useSetState('fr');
  const [currency, setCurrency] = useSetState('DZD');
  const [dateFmt, setDateFmt] = useSetState('DD/MM/YYYY');
  const [passOpen, setPassOpen] = useSetState(false);

  return (
    <Page>
      <PageHeader title="Paramètres" subtitle="Configuration de l'établissement" />
      <PageBody>
        <div className="grid grid-cols-1 lg:grid-cols-[210px_1fr] gap-6">
          <aside className="flex lg:flex-col gap-1 overflow-x-auto">
            {SETTINGS_NAV.map((s) => (
              <button key={s.id} onClick={() => setSection(s.id)} data-active={section === s.id ? '1' : '0'} className="nav-item focus-ring flex-shrink-0">
                <Icon name={s.icon} size={16} className="nav-ico text-muted" /><span>{s.label}</span>
              </button>
            ))}
          </aside>

          <div className="max-w-[680px]">
            {section === 'general' && (
              <div className="flex flex-col gap-4 animate-fade">
                <Card>
                  <SectionTitle title="Établissement" subtitle="Informations de l'organisation" />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField label="Nom de l'établissement"><input className="field focus-ring" defaultValue="Lycée Al-Farabi" /></FormField>
                    <FormField label="Type"><select className="field focus-ring"><option>Lycée</option><option>Centre de formation</option><option>École primaire</option></select></FormField>
                    <FormField label="Téléphone"><input className="field focus-ring" defaultValue="023 45 67 89" /></FormField>
                    <FormField label="Wilaya"><select className="field focus-ring"><option>Alger</option><option>Oran</option><option>Constantine</option></select></FormField>
                  </div>
                </Card>
                <Card>
                  <SectionTitle title="Apparence" subtitle="Personnalisez via le panneau Tweaks (barre d'outils)" />
                  <SettingRow title="Thème" desc="Clair, sombre ou selon le système"><Badge tone="primary">Réglable dans Tweaks</Badge></SettingRow>
                  <SettingRow title="Couleur d'accent" desc="Indigo par défaut"><Badge tone="primary">Réglable dans Tweaks</Badge></SettingRow>
                  <SettingRow title="Densité" desc="Confortable ou compacte"><Badge tone="primary">Réglable dans Tweaks</Badge></SettingRow>
                </Card>
              </div>
            )}

            {section === 'localization' && (
              <Card className="animate-fade">
                <SectionTitle title="Langue & région" subtitle="Format d'affichage de l'interface" />
                <SettingRow title="Langue de l'interface" desc="L'arabe active la mise en page RTL">
                  <div className="seg">{[['fr', 'Français'], ['ar', 'العربية'], ['en', 'English']].map(([v, l]) => <button key={v} data-on={lang === v ? '1' : '0'} onClick={() => setLang(v)}>{l}</button>)}</div>
                </SettingRow>
                <SettingRow title="Devise" desc="Affichage des montants">
                  <div className="seg">{['DZD', 'EUR', 'USD'].map((c) => <button key={c} data-on={currency === c ? '1' : '0'} onClick={() => setCurrency(c)}>{c}</button>)}</div>
                </SettingRow>
                <SettingRow title="Format de date">
                  <select className="field focus-ring !w-[160px]" value={dateFmt} onChange={(e) => setDateFmt(e.target.value)}><option>DD/MM/YYYY</option><option>MM/DD/YYYY</option><option>YYYY-MM-DD</option></select>
                </SettingRow>
                <SettingRow title="Premier jour de la semaine"><select className="field focus-ring !w-[160px]"><option>Dimanche</option><option>Lundi</option><option>Samedi</option></select></SettingRow>
              </Card>
            )}

            {section === 'notifications' && (
              <Card className="animate-fade">
                <SectionTitle title="Notifications" subtitle="Choisissez les alertes à recevoir" />
                <SettingRow title="Notifications générales" desc="Activité du système et annonces"><Switch checked={notif.general} onChange={(v) => setNotif((n) => ({ ...n, general: v }))} /></SettingRow>
                <SettingRow title="Alertes de présence" desc="Absences répétées d'un élève"><Switch checked={notif.attendance} onChange={(v) => setNotif((n) => ({ ...n, attendance: v }))} /></SettingRow>
                <SettingRow title="Rappels de paiement" desc="Échéances et séances épuisées"><Switch checked={notif.payment} onChange={(v) => setNotif((n) => ({ ...n, payment: v }))} /></SettingRow>
                <SettingRow title="Rapport hebdomadaire" desc="Résumé chaque dimanche soir"><Switch checked={notif.weekly} onChange={(v) => setNotif((n) => ({ ...n, weekly: v }))} /></SettingRow>
              </Card>
            )}

            {section === 'account' && (
              <Card className="animate-fade">
                <SectionTitle title="Profil utilisateur" />
                <div className="flex items-center gap-4 pb-4 border-b border-border">
                  <Avatar name="Yacine Mansouri" color="#6366f1" size={56} />
                  <div className="flex-1"><p className="text-[15px] font-semibold text-fg">Yacine Mansouri</p><p className="text-[12.5px] text-muted">Administrateur · y.mansouri@alfarabi.dz</p></div>
                  <Button variant="secondary" icon="upload">Changer la photo</Button>
                </div>
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <FormField label="Prénom"><input className="field focus-ring" defaultValue="Yacine" /></FormField>
                  <FormField label="Nom"><input className="field focus-ring" defaultValue="Mansouri" /></FormField>
                  <FormField label="E-mail" className="col-span-2"><input className="field focus-ring" defaultValue="y.mansouri@alfarabi.dz" /></FormField>
                </div>
                <div className="flex justify-end mt-4"><Button variant="primary" icon="check">Enregistrer</Button></div>
              </Card>
            )}

            {section === 'security' && (
              <Card className="animate-fade">
                <SectionTitle title="Sécurité" subtitle="Protégez l'accès à votre établissement" />
                <SettingRow title="Mot de passe" desc="Dernière modification il y a 3 mois"><Button variant="secondary" size="sm" icon="lock" onClick={() => setPassOpen(true)}>Modifier</Button></SettingRow>
                <SettingRow title="Authentification à deux facteurs" desc="Sécurité renforcée par SMS"><Switch checked={false} onChange={() => {}} /></SettingRow>
                <SettingRow title="Sessions actives" desc="2 appareils connectés"><Button variant="ghost" size="sm">Gérer</Button></SettingRow>
                <SettingRow title="Journal d'audit" desc="Historique des actions administratives"><Button variant="ghost" size="sm" iconRight="arrow-right">Consulter</Button></SettingRow>
              </Card>
            )}

            {section === 'system' && (
              <div className="flex flex-col gap-4 animate-fade">
                <div className="grid grid-cols-2 gap-3.5">
                  <Card><p className="text-[12.5px] text-muted">Stockage utilisé</p><p className="text-[22px] font-semibold tnum mt-1">2,4 / 10 Go</p><div className="mt-2"><Progress value={24} max={100} tone="primary" /></div></Card>
                  <Card><p className="text-[12.5px] text-muted">Base de données</p><div className="flex items-center gap-2 mt-2"><span className="w-2.5 h-2.5 rounded-full bg-success pulse-dot" /><p className="text-[15px] font-semibold text-fg">Opérationnelle</p></div><p className="text-[11.5px] text-subtle mt-1.5">Dernière sauvegarde : aujourd'hui 03:00</p></Card>
                </div>
                <Card>
                  <SectionTitle title="Informations système" />
                  <SettingRow title="Version" desc="Scolaris ERP"><Badge tone="neutral">v3.2.0</Badge></SettingRow>
                  <SettingRow title="Dernière mise à jour"><span className="text-[13px] text-muted">10 juin 2026</span></SettingRow>
                  <SettingRow title="Plan" desc="Établissement · facturation annuelle"><Badge tone="primary">Pro</Badge></SettingRow>
                  <SettingRow title="Exporter les données" desc="Téléchargement complet au format CSV"><Button variant="secondary" size="sm" icon="download">Exporter</Button></SettingRow>
                </Card>
              </div>
            )}
          </div>
        </div>
      </PageBody>
      <PasswordModal open={passOpen} onClose={() => setPassOpen(false)} />
    </Page>
  );
}

Object.assign(window, { SettingsScreen });
