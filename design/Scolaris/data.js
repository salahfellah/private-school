/* ============================================================
   SCOLARIS — demo data (Lycée Al-Farabi tenant)
   Coherent across every screen: subjects own groups, groups
   hold students, schedule references real groups/teachers/rooms.
   ============================================================ */

const fmtInt = (n) => Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g, ' ');
const money = (n) => `${fmtInt(n)} DA`;
const moneyK = (n) => `${(n / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 0 })}k`;

/* ---- subjects (each owns its groups) ---- */
const SUBJECTS = [
  { id: 'mat', name: 'Mathématiques', code: 'MAT', icon: 'hash', fee: 15000, teacherId: 't1', level: 'Tous niveaux',
    groups: [ { id: 'M1', name: 'M1', spw: 3, room: 'A101' }, { id: 'M2', name: 'M2', spw: 2, room: 'A101' }, { id: 'M3', name: 'M3', spw: 2, room: 'A104' } ] },
  { id: 'phy', name: 'Physique-Chimie', code: 'PHY', icon: 'flask', fee: 18000, teacherId: 't2', level: '2AS · 3AS',
    groups: [ { id: 'P1', name: 'P1', spw: 2, room: 'Lab-A' }, { id: 'P2', name: 'P2', spw: 2, room: 'Lab-A' } ] },
  { id: 'fra', name: 'Français', code: 'FRA', icon: 'book-open', fee: 12000, teacherId: 't3', level: '1AS · 2AS · 3AS',
    groups: [ { id: 'F1', name: 'F1', spw: 2, room: 'A102' }, { id: 'F2', name: 'F2', spw: 1, room: 'A102' } ] },
  { id: 'ang', name: 'Anglais', code: 'ANG', icon: 'globe', fee: 10000, teacherId: 't4', level: 'Tous niveaux',
    groups: [ { id: 'A1', name: 'A1', spw: 2, room: 'A103' }, { id: 'A2', name: 'A2', spw: 1, room: 'A103' } ] },
  { id: 'svt', name: 'Sciences Naturelles', code: 'SVT', icon: 'flask', fee: 13000, teacherId: 't5', level: '2AS · 3AS',
    groups: [ { id: 'S1', name: 'S1', spw: 2, room: 'Lab-B' } ] },
  { id: 'hge', name: 'Histoire-Géographie', code: 'HGE', icon: 'globe', fee: 9000, teacherId: 't6', level: '1AS · 2AS',
    groups: [ { id: 'H1', name: 'H1', spw: 1, room: 'A105' } ] },
];
const subjectById = (id) => SUBJECTS.find((s) => s.id === id);
const subjectByName = (n) => SUBJECTS.find((s) => s.name === n);

/* ---- teachers ---- */
const TEACHERS = [
  { id: 't1', first: 'Mohammed', last: 'Siad', title: 'Dr.', specialty: 'Mathématiques', rate: 3000, status: 'available', phone: '0661 23 45 67', email: 'm.siad@alfarabi.dz', hours: 18, color: '#6366f1' },
  { id: 't2', first: 'Fatima', last: 'Saïdi', title: 'Pr.', specialty: 'Physique-Chimie', rate: 3500, status: 'available', phone: '0661 23 45 70', email: 'f.saidi@alfarabi.dz', hours: 16, color: '#0ea5e9' },
  { id: 't3', first: 'Aïcha', last: 'Benhamza', title: 'Pr.', specialty: 'Français', rate: 2500, status: 'busy', phone: '0661 23 45 68', email: 'a.benhamza@alfarabi.dz', hours: 14, color: '#ec4899' },
  { id: 't4', first: 'Karim', last: 'Djamel', title: 'M.', specialty: 'Anglais', rate: 2500, status: 'available', phone: '0661 23 45 69', email: 'k.djamel@alfarabi.dz', hours: 12, color: '#10b981' },
  { id: 't5', first: 'Nadia', last: 'Cherfaoui', title: 'Dr.', specialty: 'Sciences Naturelles', rate: 3200, status: 'available', phone: '0661 23 45 72', email: 'n.cherfaoui@alfarabi.dz', hours: 10, color: '#f59e0b' },
  { id: 't6', first: 'Youssef', last: 'Hadj', title: 'M.', specialty: 'Histoire-Géographie', rate: 2000, status: 'leave', phone: '0661 23 45 71', email: 'y.hadj@alfarabi.dz', hours: 6, color: '#8b5cf6' },
];
const teacherById = (id) => TEACHERS.find((t) => t.id === id);
const teacherName = (id) => { const t = teacherById(id); return t ? `${t.title} ${t.last}` : '—'; };
const teacherFull = (id) => { const t = teacherById(id); return t ? `${t.first} ${t.last}` : '—'; };

/* ---- rooms ---- */
const ROOMS = [
  { id: 'A101', code: 'A101', capacity: 35, type: 'Classe', icon: 'monitor', status: 'occupied' },
  { id: 'A102', code: 'A102', capacity: 35, type: 'Classe', icon: 'monitor', status: 'available' },
  { id: 'A103', code: 'A103', capacity: 30, type: 'Classe', icon: 'monitor', status: 'available' },
  { id: 'A104', code: 'A104', capacity: 30, type: 'Classe', icon: 'monitor', status: 'occupied' },
  { id: 'A105', code: 'A105', capacity: 28, type: 'Classe', icon: 'monitor', status: 'maintenance' },
  { id: 'Lab-A', code: 'Lab-A', capacity: 24, type: 'Laboratoire', icon: 'flask', status: 'occupied' },
  { id: 'Lab-B', code: 'Lab-B', capacity: 24, type: 'Laboratoire', icon: 'flask', status: 'available' },
  { id: 'Inf-A', code: 'Inf-A', capacity: 20, type: 'Salle informatique', icon: 'monitor', status: 'available' },
  { id: 'Gym', code: 'Gymnase', capacity: 60, type: 'Gymnase', icon: 'dumbbell', status: 'available' },
];

/* ---- students (generated coherent set) ---- */
const AV_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6'];
const FIRST = ['Yassine', 'Sofiane', 'Lina', 'Rania', 'Amira', 'Walid', 'Nadia', 'Karim', 'Fatima', 'Mohammed', 'Sara', 'Bilal', 'Imène', 'Adel', 'Yasmine', 'Reda', 'Meriem', 'Anis', 'Salima', 'Hamza', 'Dina', 'Riad', 'Nour', 'Samy', 'Asma', 'Idir', 'Lydia', 'Mehdi'];
const LAST = ['Belkadi', 'Mansouri', 'Haddad', 'Toumi', 'Cherif', 'Bouzid', 'Salhi', 'Abdi', 'Nouri', 'Hadj', 'Brahimi', 'Kaci', 'Lounis', 'Meziane', 'Ferhat', 'Slimani', 'Bensaid', 'Ould Ali', 'Zerrouki', 'Belaid', 'Yahiaoui', 'Larbi', 'Daoud', 'Khelifi', 'Amrani', 'Bouchama', 'Tahar', 'Gacem'];
const ALL_GROUPS = SUBJECTS.flatMap((s) => s.groups.map((g) => ({ subjectId: s.id, group: g.id, fee: s.fee })));

function buildStudents() {
  const arr = [];
  for (let i = 0; i < 28; i++) {
    const seed = (i * 7 + 3);
    const nEnroll = 1 + (seed % 3); // 1-3 groups
    const picks = [];
    for (let k = 0; k < nEnroll; k++) {
      const g = ALL_GROUPS[(seed * (k + 2) + i) % ALL_GROUPS.length];
      if (!picks.some((p) => p.subjectId === g.subjectId && p.group === g.group)) picks.push(g);
    }
    const enrollments = picks.map((p, k) => {
      const left = (seed + k) % 5; // 0-4
      const status = left === 0 ? 'unpaid' : left === 1 ? 'partial' : 'ok';
      return { subjectId: p.subjectId, group: p.group, fee: p.fee, sessionsLeft: left, status };
    });
    const worst = enrollments.reduce((acc, e) => (e.status === 'unpaid' ? 'unpaid' : e.status === 'partial' && acc !== 'unpaid' ? 'partial' : acc), 'ok');
    const total = enrollments.reduce((s, e) => s + e.fee, 0);
    const paid = worst === 'ok' ? total : worst === 'partial' ? Math.round(total * 0.5) : 0;
    arr.push({
      id: `s${i + 1}`,
      first: FIRST[i % FIRST.length],
      last: LAST[i % LAST.length],
      matricule: `AF-${(1024 + i)}`,
      email: `${FIRST[i % FIRST.length].toLowerCase()}.${LAST[i % LAST.length].toLowerCase().replace(/[^a-z]/g, '')}@eleve.dz`,
      phone: `0${5 + (i % 3)}${(10 + i)} ${20 + i} ${30 + (i % 60)} ${40 + (i % 50)}`,
      level: ['1AS', '2AS', '3AS'][i % 3],
      enrollments,
      paymentStatus: worst,
      monthlyTotal: total,
      paid,
      outstanding: total - paid,
      color: AV_COLORS[i % AV_COLORS.length],
      joined: `${['09', '10', '11'][i % 3]}/2025`,
    });
  }
  return arr;
}
const STUDENTS = buildStudents();
const studentName = (s) => `${s.first} ${s.last}`;
const initials = (s) => `${(s.first || '?')[0]}${(s.last || '?')[0]}`.toUpperCase();

/* roster: students enrolled in a given subject+group */
const rosterFor = (subjectId, group) => STUDENTS.filter((s) => s.enrollments.some((e) => e.subjectId === subjectId && e.group === group));

/* featured student for the 360° profile (rich) */
const FEATURED = STUDENTS[0];
const FEATURED_PAYMENTS = [
  { id: 'p1', date: '02/06/2026', amount: 15000, method: 'Espèces', subject: 'Mathématiques', status: 'ok' },
  { id: 'p2', date: '01/06/2026', amount: 5000, method: 'Versement', subject: 'Anglais', status: 'partial' },
  { id: 'p3', date: '05/05/2026', amount: 18000, method: 'Espèces', subject: 'Physique-Chimie', status: 'ok' },
  { id: 'p4', date: '03/05/2026', amount: 15000, method: 'Chèque', subject: 'Mathématiques', status: 'ok' },
  { id: 'p5', date: '04/04/2026', amount: 10000, method: 'Espèces', subject: 'Anglais', status: 'ok' },
];
const FEATURED_ATTENDANCE = [
  { id: 'a1', date: '10/06/2026', subject: 'Mathématiques', group: 'M1', present: true },
  { id: 'a2', date: '09/06/2026', subject: 'Anglais', group: 'A1', present: true },
  { id: 'a3', date: '08/06/2026', subject: 'Physique-Chimie', group: 'P2', present: false },
  { id: 'a4', date: '07/06/2026', subject: 'Mathématiques', group: 'M1', present: true },
  { id: 'a5', date: '05/06/2026', subject: 'Anglais', group: 'A1', present: true },
  { id: 'a6', date: '04/06/2026', subject: 'Physique-Chimie', group: 'P2', present: true },
];

/* ---- today's sessions (dashboard) ---- */
const TODAY_SESSIONS = [
  { id: 'ts1', from: '08:00', to: '09:30', subjectId: 'mat', group: 'M1', teacherId: 't1', room: 'A101', status: 'done', present: 11, total: 12, alerts: 0 },
  { id: 'ts2', from: '08:00', to: '09:30', subjectId: 'phy', group: 'P1', teacherId: 't2', room: 'Lab-A', status: 'done', present: 13, total: 14, alerts: 0 },
  { id: 'ts3', from: '09:45', to: '11:15', subjectId: 'fra', group: 'F1', teacherId: 't3', room: 'A102', status: 'ongoing', present: 14, total: 16, alerts: 2 },
  { id: 'ts4', from: '09:45', to: '11:15', subjectId: 'ang', group: 'A1', teacherId: 't4', room: 'A103', status: 'ongoing', present: 18, total: 20, alerts: 1 },
  { id: 'ts5', from: '13:30', to: '15:00', subjectId: 'mat', group: 'M2', teacherId: 't1', room: 'A101', status: 'upcoming', present: 0, total: 15, alerts: 3 },
  { id: 'ts6', from: '15:15', to: '16:45', subjectId: 'svt', group: 'S1', teacherId: 't5', room: 'Lab-B', status: 'upcoming', present: 0, total: 10, alerts: 0 },
];

/* students needing attention (dashboard alerts) */
const ALERT_STUDENTS = [
  { id: 'al1', sid: 's5', name: 'Amira Cherif', reason: '0 séance restante', subject: 'Mathématiques', severity: 'danger' },
  { id: 'al2', sid: 's11', name: 'Sara Brahimi', reason: '0 séance restante', subject: 'Anglais', severity: 'danger' },
  { id: 'al3', sid: 's8', name: 'Karim Abdi', reason: '1 séance restante', subject: 'Français', severity: 'warning' },
  { id: 'al4', sid: 's14', name: 'Adel Meziane', reason: '1 séance restante', subject: 'Physique-Chimie', severity: 'warning' },
  { id: 'al5', sid: 's3', name: 'Lina Haddad', reason: '2 absences cette semaine', subject: 'Français', severity: 'warning' },
];

/* ---- finance ---- */
const MONTHS_FR = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jui', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
const REVENUE_12M = [
  { m: 'Sep', collected: 410000, billed: 520000 },
  { m: 'Oct', collected: 468000, billed: 540000 },
  { m: 'Nov', collected: 512000, billed: 560000 },
  { m: 'Déc', collected: 445000, billed: 530000 },
  { m: 'Jan', collected: 528000, billed: 590000 },
  { m: 'Fév', collected: 551000, billed: 600000 },
  { m: 'Mar', collected: 575000, billed: 620000 },
  { m: 'Avr', collected: 540000, billed: 615000 },
  { m: 'Mai', collected: 602000, billed: 660000 },
  { m: 'Jun', collected: 318000, billed: 680000 },
];
const REVENUE_BY_SUBJECT = [
  { subjectId: 'mat', revenue: 612000 },
  { subjectId: 'phy', revenue: 486000 },
  { subjectId: 'fra', revenue: 372000 },
  { subjectId: 'svt', revenue: 286000 },
  { subjectId: 'ang', revenue: 248000 },
  { subjectId: 'hge', revenue: 126000 },
];
const PAYROLL = TEACHERS.map((t) => {
  const groups = SUBJECTS.filter((s) => s.teacherId === t.id).flatMap((s) => s.groups);
  const students = groups.reduce((sum, g) => sum + rosterFor(SUBJECTS.find((s) => s.groups.includes(g)).id, g.id).length, 0);
  const sessions = groups.reduce((sum, g) => sum + g.spw, 0) * 4;
  return { id: t.id, name: `${t.title} ${t.first} ${t.last}`, specialty: t.specialty, color: t.color, students, sessions, salary: sessions * t.rate * 1.5 };
});

/* ---- activity feed / notifications ---- */
const NOTIFICATIONS = [
  { id: 'n1', icon: 'wallet', tone: 'success', title: 'Paiement reçu', body: 'Yassine Belkadi — 15 000 DA (Mathématiques)', time: 'Il y a 8 min', unread: true },
  { id: 'n2', icon: 'alert-circle', tone: 'danger', title: '2 élèves à relancer', body: 'Séances épuisées en Anglais A1', time: 'Il y a 25 min', unread: true },
  { id: 'n3', icon: 'user-plus', tone: 'info', title: 'Nouvel élève inscrit', body: 'Meriem Bensaid — 2 groupes', time: 'Il y a 1 h', unread: true },
  { id: 'n4', icon: 'calendar', tone: 'warning', title: 'Conflit d\'emploi du temps', body: 'Salle A101 — Lundi 08:00 (2 séances)', time: 'Il y a 2 h', unread: false },
  { id: 'n5', icon: 'check-circle', tone: 'success', title: 'Présence enregistrée', body: 'Physique-Chimie P1 — 13/14 présents', time: 'Il y a 3 h', unread: false },
  { id: 'n6', icon: 'door-open', tone: 'neutral', title: 'Salle en maintenance', body: 'A105 indisponible jusqu\'au 14/06', time: 'Hier', unread: false },
];

/* KPIs derived */
const KPI = {
  students: STUDENTS.length,
  activeGroups: SUBJECTS.reduce((s, x) => s + x.groups.length, 0),
  teachers: TEACHERS.length,
  collectedMonth: 318000,
  billedMonth: 680000,
  outstanding: STUDENTS.reduce((s, x) => s + x.outstanding, 0),
  attendanceRate: 92,
  unpaid: STUDENTS.filter((s) => s.paymentStatus === 'unpaid').length,
  partial: STUDENTS.filter((s) => s.paymentStatus === 'partial').length,
};

Object.assign(window, {
  fmtInt, money, moneyK, SUBJECTS, subjectById, subjectByName, TEACHERS, teacherById, teacherName, teacherFull,
  ROOMS, STUDENTS, studentName, initials, rosterFor, FEATURED, FEATURED_PAYMENTS, FEATURED_ATTENDANCE,
  TODAY_SESSIONS, ALERT_STUDENTS, MONTHS_FR, REVENUE_12M, REVENUE_BY_SUBJECT, PAYROLL, NOTIFICATIONS, KPI, ALL_GROUPS,
});
