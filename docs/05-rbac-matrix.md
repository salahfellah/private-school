# 05 — RBAC Matrix

## 1. Model

- **Permissions** are a seeded catalog of `module.action` codes — the single source of
  truth lives in `packages/shared/src/permissions.ts` (used by API guards and frontend
  route/UI gating).
- **Roles** are sets of permissions. 7 **system roles** are seeded (below); each school
  can clone/create **custom roles** and edit their permission sets (Settings → Roles),
  satisfying "permissions must be configurable". System roles are read-only.
- A **membership** = user × school × role. Effective permissions = union over the user's
  roles in the active school. Super Admin bypasses school scoping.
- Guards: `@RequirePermissions('students.create')` on routes; row-level scoping for
  Teacher (own sessions/groups), Student (self), Parent (own children) enforced in use cases.

## 2. Permission catalog

```
schools.read  schools.update  schools.manage          platform.schools.manage
users.read  users.create  users.update  users.delete  roles.manage
students.read  students.create  students.update  students.delete
students.export  students.remind
guardians.read  guardians.manage
subjects.read  subjects.create  subjects.update  subjects.delete
groups.read  groups.create  groups.update  groups.delete
teachers.read  teachers.create  teachers.update  teachers.delete
rooms.read  rooms.create  rooms.update  rooms.delete
schedule.read  schedule.create  schedule.update  schedule.delete  schedule.resolve_conflicts
attendance.read  attendance.mark  attendance.history
finance.read  finance.payments.record  finance.payments.void
finance.invoices.manage  finance.payroll.read  finance.payroll.pay
finance.forecast.read  finance.export
dashboard.read  notifications.read  search.read
audit.read  settings.read  settings.update
portal.self.read
```

## 3. System role → permission matrix

✅ full · 👁 read-only · 🔒 scoped to own records · — none

| Module / capability | Super Admin | Director | Academic Mgr | Teacher | Accountant | Student | Parent |
|---|---|---|---|---|---|---|---|
| Platform: manage schools | ✅ | — | — | — | — | — | — |
| School settings (info, locale, plan) | ✅ | ✅ | 👁 | — | — | — | — |
| Users & memberships | ✅ | ✅ | — | — | — | — | — |
| Roles & permissions (custom roles) | ✅ | ✅ | — | — | — | — | — |
| Dashboard | ✅ | ✅ | ✅ | 🔒 (own day) | ✅ (finance KPIs) | — | — |
| Students: read | ✅ | ✅ | ✅ | 🔒 (own groups) | 👁 | 🔒 self | 🔒 children |
| Students: create/update/delete | ✅ | ✅ | ✅ | — | — | — | — |
| Students: export / bulk | ✅ | ✅ | ✅ | — | 👁 export | — | — |
| Reminders (relance SMS) | ✅ | ✅ | ✅ | — | ✅ | — | — |
| Guardians | ✅ | ✅ | ✅ | — | 👁 | — | 🔒 self |
| Subjects & groups | ✅ | ✅ | ✅ | 👁 | 👁 | 👁 (enrolled) | 👁 (children's) |
| Teachers | ✅ | ✅ | ✅ | 🔒 self 👁 | 👁 | — | — |
| Rooms | ✅ | ✅ | ✅ | 👁 | — | — | — |
| Schedule: read | ✅ | ✅ | ✅ | 🔒 own | 👁 | 🔒 own | 🔒 children |
| Schedule: create/edit/delete, resolve conflicts | ✅ | ✅ | ✅ | — | — | — | — |
| Attendance: mark | ✅ | ✅ | ✅ | 🔒 own sessions | — | — | — |
| Attendance: history/stats | ✅ | ✅ | ✅ | 🔒 own groups | 👁 | 🔒 self | 🔒 children |
| Finance overview / transactions | ✅ | ✅ | 👁 | — | ✅ | 🔒 own payments | 🔒 children |
| Record payment | ✅ | ✅ | — | — | ✅ | — | — |
| Void payment | ✅ | ✅ | — | — | ✅ | — | — |
| Invoices | ✅ | ✅ | — | — | ✅ | 🔒 own | 🔒 children |
| Payroll read / pay | ✅ | ✅ | — | 🔒 own payslip | ✅ | — | — |
| Forecast | ✅ | ✅ | — | — | ✅ | — | — |
| Notifications | ✅ | ✅ | ✅ | ✅ | ✅ | 🔒 | 🔒 |
| Audit log | ✅ | ✅ | — | — | — | — | — |
| Saved views (own) | ✅ | ✅ | ✅ | ✅ | ✅ | — | — |

## 4. Frontend enforcement

- `<PermissionRoute perm="finance.read">` hides routes; sidebar items filtered by the
  same codes; action buttons (`Encaisser`, `Nouvel élève`, bulk bars, menus) wrapped in
  `<Can perm="…">`.
- Role landing pages: Director/Academic → dashboard; Teacher → attendance; Accountant →
  finance; Student/Parent → portal profile.
- The permission list arrives in `GET /auth/me` and is cached in the auth store; UI
  gating is UX only — the API guard is authoritative.
