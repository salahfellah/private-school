# 01 — Design Analysis (Source of Truth: `/design`)

The design folder contains three iterations of the same product. **`design/Scolaris`** is the
final, most complete iteration and is the canonical reference. The other two
(`design/School ERP`, `design/uploads/school-erp-design-fixed (3)`) are earlier passes of the
identical domain and confirm the same screens; any feature appearing in them but not in
Scolaris is noted below and kept.

**Product**: ERP for private schools / tutoring centers (tenant in the design: *Lycée Al-Farabi*,
Algeria — DZD currency, levels 1AS/2AS/3AS, school week Sunday→Thursday, FR/AR/EN with RTL).

---

## 1. Screens inventory (implement exactly these)

| # | Route (design) | Screen | Source file |
|---|---|---|---|
| 1 | `dashboard` | Tableau de bord — KPI cards (active students, collected/month, unpaid, attendance rate, each with sparkline + delta), Planning du jour (today's sessions w/ status done/ongoing/upcoming, present/total progress, at-risk count), Alertes élèves, mini revenue chart (6 months), Activité récente feed, Occupation des salles | `screens-dashboard.jsx` |
| 2 | `students` | Élèves — data table (avatar, matricule, level badge, group chips, monthly fee, payment badge, row actions), saved-views rail (Tous / Impayés / Paiement partiel / Séances épuisées / Nouveaux + "Nouvelle vue"), search, level segmented filter, extra filters button, selectable rows + bulk actions (Relancer, Changer de groupe, Exporter), export, result count | `screens-students.jsx` |
| 3 | `student` | Profil élève 360° — breadcrumb, identity card (contact chips, enrolled groups w/ sessions-left badges), tabs: Aperçu (KPIs, account balance progress, last payments), Paiements (table), Présence (KPIs + history), Historique (timeline). Header actions: Relancer (SMS confirm dialog), Modifier, Encaisser | `screens-students.jsx` |
| 4 | `finance` | Finance — tabs: **Vue d'ensemble** (KPIs: collected, billed, receivables, recovery rate; area+bar chart collected vs billed w/ 6M/12M/Year range + hover tooltip; donut revenue by subject; recent transactions table), **Paie enseignants** (payroll KPIs + table: students, sessions/month, estimated salary, Payer action), **Prévisions** (projection chart, year-end projection, at-risk receivables, quarterly growth, 3 scenarios optimiste/réaliste/prudent) | `screens-finance.jsx` |
| 5 | `schedule` | Emploi du temps — week calendar Sun–Thu 08:00–17:00, colored session blocks, overlap side-by-side layout, **conflict detection** (same room or teacher overlapping → red ring + warning banner + "Résoudre"), subject filter, print, session detail drawer (info, conflict notice, roster count, "Faire l'appel", edit/delete), add/edit session modal. Earlier iterations add view filters by group/teacher/subject/**student** — kept | `screens-schedule.jsx` |
| 6 | `attendance` | Présence — session picker rail (today's sessions), sticky summary bar (counts present/late/absent/unmarked, "Tout présent", save), roster grid with per-student P/R/A toggle buttons; mobile flow with tap-to-cycle. Earlier iteration adds date picker + "séance supplémentaire" toggle — kept | `screens-attendance.jsx` |
| 7 | `subjects` | Matières & Groupes — KPIs, expandable subject cards (code chip, teacher, level, students count, fee), nested group cards (sessions/week, room, roster avatars), add group inline, subject menu (edit / add group / reassign teacher / delete), modals for subject (incl. color picker) & group | `screens-academics.jsx` |
| 8 | `teachers` | Enseignants — card grid (avatar, title+name, specialty, availability badge, stats: subjects / h-week / rate per session, phone), search, menu (edit / schedule / payslip / delete), teacher modal | `screens-academics.jsx` |
| 9 | `rooms` | Salles — status KPIs, card grid (type icon, status badge, capacity), menu (edit / planning / delete), room modal (code, capacity, type, status, equipment) | `screens-academics.jsx` |
| 10 | `settings` | Paramètres — sections: Général (establishment info, appearance), Langue & région (FR/AR/EN w/ RTL, currency DZD/EUR/USD, date format, first day of week), Notifications (4 toggles incl. weekly report), Compte (profile + photo), Sécurité (password modal, 2FA, active sessions, **journal d'audit**), Système (storage, DB status/backup, version, plan, **full CSV export**) | `screens-settings.jsx` |

## 2. App shell (global)

- **Sidebar**: grouped nav — Pilotage (Dashboard, Finance), Pédagogie (Élèves w/ count badge, Présence, Emploi du temps, Matières & Groupes), Ressources (Enseignants, Salles), footer Paramètres. Tenant header (logo + school name). Compact/flat/grouped variants. Mobile slide-over.
- **Topbar**: global search trigger (⌘K), **"Créer" menu** (élève / paiement / séance / matière / enseignant / salle — navigates to owner screen then opens its modal), language switcher FR/AR/EN, theme toggle light/dark, notification bell w/ unread dot, user menu (Mon profil, Paramètres du compte, **Changer d'établissement**, Déconnexion).
- **Command palette (⌘K)**: grouped results — Actions, Aller à, Élèves (search by name/matricule); keyboard navigation.
- **Notification center**: drawer, All/Unread tabs, toned icons, mark-all-read. Notification types seen: payment received, students to chase, new enrollment, **schedule conflict**, attendance saved, room maintenance.
- **Theming**: light/dark, 5 accent colors, density, radius — user preferences.

## 3. Business rules extracted

1. **Hierarchy**: School → Subjects → Groups → Enrollments. A subject has a monthly fee, a head teacher, target level(s), a color and a code; groups have sessions/week and a default room.
2. **Enrollment**: a student joins 1..n groups; monthly total = Σ enrolled-group fees ("les frais mensuels se cumulent automatiquement").
3. **Session credits**: each enrollment tracks `sessionsLeft`; 0 left = danger alert ("0 séance restante"), 1 left = warning. Payments replenish credits; attendance consumes them.
4. **Payment status** per student = worst of enrollments: `unpaid` < `partial` < `ok`. Outstanding = billed − paid.
5. **Payments**: methods Espèces / Chèque / Versement / Carte; quick-amount shortcuts; tied to a student + subject.
6. **Payroll**: teacher salary ≈ sessions/month × rate/session (the demo applies a ×1.5 coefficient — make the coefficient configurable per school); "Payer" marks an entry paid.
7. **Schedule conflicts**: two sessions overlap on the same day AND share a room or a teacher ⇒ conflict; surfaced on calendar, in drawer, and as a notification.
8. **Attendance**: per session, statuses Present / Late / Absent (+ unmarked); "Tout présent" bulk; saving an attendance sheet emits an activity event; repeated absences raise alerts ("2 absences cette semaine").
9. **Reminders (relance)**: SMS to the parent's phone for unpaid/exhausted credits; available per student, in bulk, and from alerts.
10. **Unenrolling a student** removes group memberships but **keeps payment history** (soft delete).
11. **Deleting a subject** cascades to its groups; students stay enrolled in other subjects. Deleting a teacher requires reassigning subjects. Deleting a room requires reassigning its sessions.
12. **Dashboard alerting**: students with exhausted/low credits or repeated absences; sessions "à risque" count surfaced on upcoming sessions.
13. **Multi-establishment**: user menu has "Changer d'établissement" ⇒ multi-tenant with per-school membership.
14. **Localization**: FR default, AR (RTL), EN; currency display configurable; date format & first day of week configurable (Sunday default).
15. **Audit**: settings expose "Journal d'audit — Historique des actions administratives".
16. **Sessions** run on a weekly template (Sun–Thu, 08:00–17:00 grid) and materialize as daily sessions with statuses done / ongoing / upcoming (+ cancelled).

## 4. Actors observed → roles

The design shows an **Administrateur** account operating everything. Required roles
(per spec) map onto the same screens with scoped permissions: Super Admin (platform),
School Director, Academic Manager, Teacher (attendance + own schedule), Accountant
(finance), Student & Parent (read-only portal scope: profile, payments, schedule,
attendance). See `05-rbac-matrix.md`.

## 5. Out of scope (not in design — deliberately NOT invented)

Exams/grades, library, transport, HR beyond payroll, online payments gateway,
messaging/chat. The architecture leaves room for them as future modules only.
