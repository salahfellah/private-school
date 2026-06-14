/* ============================================================
   SCOLARIS — shared create/edit modal forms
   Each modal takes an optional entity prop → edit mode (prefilled).
   ============================================================ */
const { useState: useFormState, useEffect: useFormEffect } = React;

const SUBJECT_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6', '#f97316', '#06b6d4'];

function FormGrid({ children }) { return <div className="grid grid-cols-2 gap-4">{children}</div>; }
function SaveFooter({ onClose, onSave, label }) {
  return <><Button variant="ghost" onClick={onClose}>Annuler</Button><Button variant="primary" icon="check" onClick={onSave}>{label}</Button></>;
}

/* ---------- ROOM ---------- */
function RoomModal({ open, onClose, room }) {
  const isEdit = !!room;
  const statusLabel = { available: 'Libre', occupied: 'Occupée', maintenance: 'Maintenance' };
  return (
    <Modal open={open} onClose={onClose} icon="door-open" title={isEdit ? 'Modifier la salle' : 'Nouvelle salle'}
      subtitle={isEdit ? room.code : 'Ajouter une salle ou une ressource'}
      footer={<SaveFooter onClose={onClose} onSave={onClose} label={isEdit ? 'Enregistrer' : 'Créer la salle'} />}>
      <FormGrid>
        <FormField label="Nom / Code" required><input className="field focus-ring" defaultValue={room && room.code} placeholder="A106" /></FormField>
        <FormField label="Capacité" required><input className="field focus-ring tnum" type="number" defaultValue={room && room.capacity} placeholder="30" /></FormField>
        <FormField label="Type"><select className="field focus-ring" defaultValue={room && room.type}><option>Classe</option><option>Laboratoire</option><option>Salle informatique</option><option>Gymnase</option></select></FormField>
        <FormField label="Statut"><select className="field focus-ring" defaultValue={room ? statusLabel[room.status] : 'Libre'}><option>Libre</option><option>Occupée</option><option>Maintenance</option></select></FormField>
      </FormGrid>
      <FormField label="Équipements (optionnel)"><input className="field focus-ring" defaultValue="" placeholder="Tableau interactif, projecteur…" /></FormField>
    </Modal>
  );
}

/* ---------- TEACHER ---------- */
function TeacherModal({ open, onClose, teacher }) {
  const isEdit = !!teacher;
  const statusLabel = { available: 'Disponible', busy: 'En cours', leave: 'En congé' };
  return (
    <Modal open={open} onClose={onClose} icon="graduation-cap" size="lg" title={isEdit ? "Modifier l'enseignant" : 'Nouvel enseignant'}
      subtitle={isEdit ? `${teacher.title} ${teacher.first} ${teacher.last}` : 'Ajouter un membre du corps enseignant'}
      footer={<SaveFooter onClose={onClose} onSave={onClose} label={isEdit ? 'Enregistrer' : "Ajouter l'enseignant"} />}>
      <FormGrid>
        <FormField label="Prénom" required><input className="field focus-ring" defaultValue={teacher && teacher.first} placeholder="Mohammed" /></FormField>
        <FormField label="Nom" required><input className="field focus-ring" defaultValue={teacher && teacher.last} placeholder="Siad" /></FormField>
        <FormField label="Titre"><select className="field focus-ring" defaultValue={teacher && teacher.title}><option>M.</option><option>Mme</option><option>Dr.</option><option>Pr.</option></select></FormField>
        <FormField label="Spécialité" required><select className="field focus-ring" defaultValue={teacher && teacher.specialty}>{SUBJECTS.map((s) => <option key={s.id}>{s.name}</option>)}</select></FormField>
        <FormField label="Tarif / séance (DA)"><input className="field focus-ring tnum" type="number" defaultValue={teacher && teacher.rate} placeholder="3000" /></FormField>
        <FormField label="Disponibilité"><select className="field focus-ring" defaultValue={teacher ? statusLabel[teacher.status] : 'Disponible'}><option>Disponible</option><option>En cours</option><option>En congé</option></select></FormField>
        <FormField label="Téléphone"><input className="field focus-ring" defaultValue={teacher && teacher.phone} placeholder="0661 00 00 00" /></FormField>
        <FormField label="E-mail"><input className="field focus-ring" defaultValue={teacher && teacher.email} placeholder="prenom.nom@alfarabi.dz" /></FormField>
      </FormGrid>
    </Modal>
  );
}

/* ---------- SUBJECT ---------- */
function SubjectModal({ open, onClose, subject }) {
  const isEdit = !!subject;
  const [color, setColor] = useFormState((subject && subject.color) || SUBJECT_COLORS[0]);
  useFormEffect(() => { if (open) setColor((subject && subject.color) || SUBJECT_COLORS[0]); }, [open, subject]);
  return (
    <Modal open={open} onClose={onClose} icon="book-open" size="lg" title={isEdit ? 'Modifier la matière' : 'Nouvelle matière'}
      subtitle={isEdit ? subject.name : 'Créer une matière et son enseignant'}
      footer={<SaveFooter onClose={onClose} onSave={onClose} label={isEdit ? 'Enregistrer' : 'Créer la matière'} />}>
      <FormGrid>
        <FormField label="Nom de la matière" required className="col-span-2"><input className="field focus-ring" defaultValue={subject && subject.name} placeholder="Mathématiques" /></FormField>
        <FormField label="Code" required><input className="field focus-ring uppercase" maxLength={4} defaultValue={subject && subject.code} placeholder="MAT" /></FormField>
        <FormField label="Frais mensuel (DA)" required><input className="field focus-ring tnum" type="number" defaultValue={subject && subject.fee} placeholder="15000" /></FormField>
        <FormField label="Enseignant titulaire"><select className="field focus-ring" defaultValue={subject && subject.teacherId}>{TEACHERS.map((t) => <option key={t.id} value={t.id}>{t.title} {t.first} {t.last}</option>)}</select></FormField>
        <FormField label="Niveau"><input className="field focus-ring" defaultValue={subject && subject.level} placeholder="Tous niveaux" /></FormField>
      </FormGrid>
      <FormField label="Couleur d'identification">
        <div className="flex flex-wrap gap-2 mt-0.5">
          {SUBJECT_COLORS.map((c) => (
            <button key={c} onClick={() => setColor(c)} aria-label={c} className="w-8 h-8 rounded-full transition-transform" style={{ background: c, transform: color === c ? 'scale(1.12)' : 'none', boxShadow: color === c ? `0 0 0 2px var(--c-surface), 0 0 0 4px ${c}` : 'none' }} />
          ))}
        </div>
      </FormField>
    </Modal>
  );
}

/* ---------- GROUP ---------- */
function GroupModal({ open, onClose, subject, group }) {
  const isEdit = !!group;
  return (
    <Modal open={open} onClose={onClose} icon="layout-grid" title={isEdit ? 'Modifier le groupe' : 'Nouveau groupe'}
      subtitle={subject ? subject.name : 'Ajouter un groupe'}
      footer={<SaveFooter onClose={onClose} onSave={onClose} label={isEdit ? 'Enregistrer' : 'Créer le groupe'} />}>
      <FormGrid>
        <FormField label="Nom du groupe" required><input className="field focus-ring" defaultValue={group && group.name} placeholder="M4" /></FormField>
        <FormField label="Séances / semaine"><input className="field focus-ring tnum" type="number" min="1" max="7" defaultValue={(group && group.spw) || 2} /></FormField>
        <FormField label="Salle attribuée"><select className="field focus-ring" defaultValue={group && group.room}>{ROOMS.map((r) => <option key={r.id}>{r.code}</option>)}</select></FormField>
        <FormField label="Frais mensuel (DA)"><input className="field focus-ring tnum" type="number" defaultValue={subject && subject.fee} placeholder="15000" /></FormField>
      </FormGrid>
    </Modal>
  );
}

/* ---------- PASSWORD ---------- */
function PasswordModal({ open, onClose }) {
  return (
    <Modal open={open} onClose={onClose} icon="lock" title="Modifier le mot de passe" subtitle="Choisissez un mot de passe robuste"
      footer={<SaveFooter onClose={onClose} onSave={onClose} label="Mettre à jour" />}>
      <FormField label="Mot de passe actuel" required><input className="field focus-ring" type="password" placeholder="••••••••" /></FormField>
      <FormField label="Nouveau mot de passe" required hint="Au moins 8 caractères, une majuscule et un chiffre."><input className="field focus-ring" type="password" placeholder="••••••••" /></FormField>
      <FormField label="Confirmer le mot de passe" required><input className="field focus-ring" type="password" placeholder="••••••••" /></FormField>
    </Modal>
  );
}

Object.assign(window, { RoomModal, TeacherModal, SubjectModal, GroupModal, PasswordModal, SUBJECT_COLORS });
