# 04 — REST API Design (`/api/v1`)

## 1. Conventions

- **Versioning**: URI prefix `/api/v1` (NestJS URI versioning).
- **Tenancy**: `X-School-Id: <uuid>` header on every tenant route; must match one of the
  caller's memberships (403 otherwise). Super Admin may target any school.
- **Auth**: `Authorization: Bearer <accessToken>` (JWT, 15 min). Refresh via httpOnly
  secure cookie (web) or body (mobile).
- **Envelope** (consistent response structure):

```jsonc
// success
{ "success": true, "data": { … }, "meta": { "page": 1, "limit": 20, "total": 412, "totalPages": 21 } }
// error (global filter)
{ "success": false, "error": { "code": "STUDENT_NOT_FOUND", "message": "…", "details": [ … ] }, "traceId": "…" }
```

- **List query grammar** (uniform on all list endpoints):
  `?page=1&limit=20&sort=lastName:asc,createdAt:desc&search=bel&filter[level]=2AS&filter[paymentStatus]=UNPAID`
  — parsed by a shared `ListQueryPipe`; `limit` capped at 100; `search` hits
  name/matricule/code fields per resource.
- **Errors**: domain errors map to stable `code`s; validation errors return 422 with field
  details; 401/403/404/409 used semantically.
- **Swagger**: `/api/docs` (OpenAPI 3), tags per module, DTO schemas, bearer + header auth.
- **Idempotency**: `Idempotency-Key` header honored on `POST /payments` and
  `POST /attendance/sessions/:id` (Redis-backed, 24 h).

## 2. Endpoints by module

### Auth (`/auth`) — public unless noted
| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/login` | email+password → access + refresh (+ memberships list) |
| POST | `/auth/refresh` | rotate refresh token (reuse detection revokes family) |
| POST | `/auth/logout` | revoke current refresh token *(auth)* |
| POST | `/auth/logout-all` | revoke all sessions *(auth)* |
| GET | `/auth/me` | profile + memberships + effective permissions *(auth)* |
| PATCH | `/auth/me` | update own profile *(auth)* |
| PATCH | `/auth/me/password` | change password (current required) *(auth)* |
| GET | `/auth/sessions` | active sessions (device, ip, lastUsed) *(auth)* |
| DELETE | `/auth/sessions/:id` | revoke one session *(auth)* |

### Schools & platform (`/schools`) — Super Admin except own-school read/update
`GET /schools` · `POST /schools` · `GET /schools/:id` · `PATCH /schools/:id` ·
`DELETE /schools/:id` · `GET /schools/current` · `PATCH /schools/current`
(settings: info, localization, payroll coefficient) ·
`GET/POST/PATCH /schools/current/academic-years`

### Users, roles & permissions (`/users`, `/roles`)
`GET /users` (staff of current school) · `POST /users` (create + membership) ·
`GET/PATCH/DELETE /users/:id` · `POST /users/:id/memberships` · `DELETE /memberships/:id` ·
`GET /roles` · `POST /roles` (custom role) · `GET/PATCH/DELETE /roles/:id` ·
`PUT /roles/:id/permissions` (replace set) · `GET /permissions` (catalog)

### Students (`/students`)
| Method | Path | Notes |
|---|---|---|
| GET | `/students` | list: search, filter[level], filter[paymentStatus], filter[sessionsLow]=true, filter[joinedMonth], sort, pagination |
| POST | `/students` | identity + optional `groupIds[]` → creates enrollments atomically |
| GET | `/students/:id` | 360° profile: identity, guardians, enrollments w/ sessionsRemaining, balances |
| PATCH | `/students/:id` | edit identity / level / groups diff |
| DELETE | `/students/:id` | "Désinscrire" — soft delete + withdraw enrollments; history preserved |
| GET | `/students/:id/payments` | payment history (paginated) |
| GET | `/students/:id/attendance` | attendance history + rate |
| GET | `/students/:id/timeline` | merged event history (payments, attendance, enrollments, reminders) |
| POST | `/students/:id/reminders` | queue SMS relance to parent |
| POST | `/students/bulk/reminders` | bulk relance (`studentIds[]`) |
| POST | `/students/bulk/group-change` | bulk move between groups |
| POST | `/students/export` | CSV/XLSX export job → job id → download URL |

### Guardians (`/guardians`): full CRUD + `GET /guardians/:id/students`

### Subjects & groups (`/subjects`, `/groups`)
`GET /subjects` (with groups, student counts, fee) · `POST /subjects` ·
`GET/PATCH/DELETE /subjects/:id` (delete warns: groups removed, other enrollments kept) ·
`PATCH /subjects/:id/teacher` (reassign) ·
`POST /subjects/:id/groups` · `GET/PATCH/DELETE /groups/:id` ·
`GET /groups/:id/roster` (enrolled students)

### Teachers (`/teachers`)
`GET /teachers` (search, filter[status]) · `POST` · `GET/PATCH/DELETE /teachers/:id`
(delete blocked while subjects assigned → 409 with reassignment hint) ·
`GET /teachers/:id/schedule` · `GET /teachers/:id/payroll`

### Rooms (`/rooms`)
`GET /rooms` · `POST` · `GET/PATCH/DELETE /rooms/:id` (delete blocked while slots
reference it) · `GET /rooms/:id/schedule` · occupancy snapshot in dashboard endpoint

### Schedule (`/schedule`)
| Method | Path | Notes |
|---|---|---|
| GET | `/schedule/slots` | weekly template; filters: subjectId, groupId, teacherId, roomId, studentId (via enrollments) |
| POST | `/schedule/slots` | create; response includes `conflicts[]` (room/teacher overlaps) |
| PATCH | `/schedule/slots/:id` | move/edit; re-runs conflict detection |
| DELETE | `/schedule/slots/:id` | remove from template |
| GET | `/schedule/conflicts` | current conflicts list (banner + "Résoudre") |
| GET | `/schedule/sessions?date=&from=&to=` | dated sessions (dashboard "Planning du jour", attendance picker) |
| POST | `/schedule/sessions` | extra session ("séance supplémentaire") |
| PATCH | `/schedule/sessions/:id` | edit/cancel one occurrence |
| GET | `/schedule/print?week=` | printable payload/PDF |

### Attendance (`/attendance`)
| Method | Path | Notes |
|---|---|---|
| GET | `/attendance/sessions/:sessionId` | roster + existing marks |
| PUT | `/attendance/sessions/:sessionId` | bulk save `[{studentId, status}]` (tx: upsert, consume credits, rollups, alerts) |
| GET | `/attendance/history` | filters: groupId, studentId, date range |
| GET | `/attendance/stats` | rates for dashboard/profile KPIs |

### Finance (`/finance`)
| Method | Path | Notes |
|---|---|---|
| GET | `/finance/overview?range=6m\|12m\|year` | KPIs + collected-vs-billed series + revenue by subject (cached) |
| GET | `/finance/transactions` | recent payments (paginated, filters: method, status, date) |
| POST | `/finance/payments` | record payment (student, enrollment/subject, amount, method) → receipt no., credits, status recompute |
| GET | `/finance/payments/:id` · POST `/finance/payments/:id/void` | detail / void (audited) |
| GET | `/finance/invoices` · GET `/finance/invoices/:id` | monthly invoices |
| POST | `/finance/invoices/generate` | trigger billing run for a period (also cron) |
| GET | `/finance/payroll?period=2026-06` | payroll table (sessions × rate × coefficient) |
| POST | `/finance/payroll/:entryId/pay` | mark paid |
| GET | `/finance/forecast` | projection + scenarios (95/90/80 % recovery) |
| POST | `/finance/export` | report export job |

### Dashboard (`/dashboard`)
`GET /dashboard` — single aggregate: KPI row (+sparklines), today's sessions, student
alerts (credits exhausted/low, repeated absences), revenue mini-series, activity feed,
room occupancy. Cached 60 s per school.

### Notifications (`/notifications`)
`GET /notifications?unread=true` · `PATCH /notifications/:id/read` ·
`POST /notifications/read-all` · `GET/PUT /notifications/settings`

### Search (`/search`)
`GET /search?q=` — ⌘K palette: students, teachers, subjects, payments (receipt no.),
grouped results, permission-filtered.

### Saved views (`/saved-views`): CRUD scoped to user+screen.

### Audit (`/audit-logs`): `GET /audit-logs` (filters: actor, entityType, action, date) — Director/Super Admin.

### Portal (student/parent scope — same API, scoped by role)
`GET /portal/me` (linked student(s)) · `GET /portal/students/:id/schedule` ·
`…/payments` · `…/attendance` — guards restrict to own/children records.

## 3. Async & jobs
- Exports and bulk reminders return `202 { jobId }`; `GET /jobs/:id` for status/result URL.
- Cron: monthly billing (1st 02:00), nightly session materialization (+7 days),
  minute-level session status flip, Sunday-evening weekly report (per user setting).

## 4. Rate limiting
Global 100 req/min/user; `/auth/login` 5/min/IP + exponential lockout; export endpoints 5/h.
