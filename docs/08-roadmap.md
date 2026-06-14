# 08 — Implementation Roadmap

Sized for a small team (2 BE, 2 FE) — phases are vertical slices, each ending deployable.

## Phase 0 — Foundations (week 1)
- Monorepo (pnpm workspaces), CI (lint, typecheck, test, prisma validate), docker-compose
  (postgres + redis), envs.
- API skeleton: config, Prisma service + tenancy/soft-delete extension, response envelope,
  exception filter, ListQueryPipe, Swagger, helmet/CORS/throttler, pino, CLS context.
- Web skeleton: Vite + Tailwind tokens from the Scolaris theme, shadcn setup, router with
  lazy routes, axios client, query client, i18n scaffolding (fr/ar/en + RTL), theme store.
- `packages/shared`: permission codes, zod schemas, shared types.
- **Migration 1** + seed: permissions, system roles, demo tenant.

## Phase 1 — Identity & access (weeks 2-3)
- Auth: login, bcrypt, JWT access + rotating refresh (family reuse detection), logout,
  sessions list/revoke, change password, /auth/me with effective permissions.
- Tenancy: memberships, X-School-Id guard, school switcher; RBAC guard + decorators;
  roles CRUD + role-permission editor (configurable RBAC).
- Audit log writer + query endpoint. Frontend: login page, school select, protected /
  permission routes, app shell (sidebar groups, topbar, user menu), 403/404 pages.
- ✅ Exit: all 7 roles can log in and see permission-filtered navigation.

## Phase 2 — Academic core (weeks 4-5)
- Modules: subjects + groups, teachers, rooms (CRUD, constraints from design copy:
  teacher delete blocked w/ subjects, room delete blocked w/ slots; subject delete
  cascades groups).
- Students: list (server pagination/sort/search/filters + saved views), create/edit modal
  with multi-group enrollment & live fee total, withdraw (history kept), guardians.
- Frontend screens 7/8/9 + Élèves list. Unit tests on enrollment invariants.
- ✅ Exit: full academic setup of a school reproducible from the UI.

## Phase 3 — Scheduling & attendance (weeks 6-7)
- Schedule slots CRUD + conflict detector (domain service + endpoint + banner),
  filters (subject/group/teacher/room/student), print payload.
- Session materialization job (+7 days), status flip job, extra sessions.
- Attendance: roster fetch, bulk save (tx: credits consumption, rollups, alerts on
  exhausted credits / repeated absences), history & stats; optimistic UI, mobile flow.
- Notifications module (feed, settings, event subscribers) — conflict & attendance events.
- ✅ Exit: week grid matches design incl. red conflict states; one-click appel works.

## Phase 4 — Finance (weeks 8-9)
- Payments (receipt numbers, idempotency, allocation, session credits, status recompute,
  void), invoices + monthly billing run, transactions list.
- Finance overview aggregates (cached), revenue-by-subject, payroll computation
  (sessions × rate × school coefficient) + pay action, forecast scenarios.
- Reminders: SMS port + queue, single/bulk relance, reminder log.
- Frontend Finance screen (3 tabs, charts), payment modal w/ quick amounts, student
  profile payments tab, relance dialogs.
- ✅ Exit: enroll → invoice → pay → credits → attendance lifecycle is end-to-end tested (e2e).

## Phase 5 — Dashboard, search, settings (week 10)
- Dashboard aggregate endpoint (cached 60 s) + screen (KPIs w/ sparklines, today planning,
  alerts, mini revenue, activity, room occupancy).
- ⌘K search endpoint + command palette; saved views CRUD; exports queue (CSV/XLSX) +
  jobs endpoints; weekly report job.
- Settings screens: establishment, localization, notification toggles, account, security
  (password, sessions, 2FA TOTP, audit link), system (export), roles editor.
- Portal (student/parent read-only) pages.
- ✅ Exit: every screen in `01-design-analysis.md` implemented pixel-faithful.

## Phase 6 — Hardening & launch (weeks 11-12)
- Test coverage targets: domain 90 %, use cases 80 %; e2e suite green in CI;
  FE component/integration suites.
- Performance pass: query plans on list endpoints (10k+ students), cache hit rates,
  bundle budget (<250 kB initial), Lighthouse.
- Security review: rate limits, token rotation, OWASP checklist, dependency audit,
  backup/restore drill, observability (metrics + alerting).
- UAT with seeded multi-campus data; data import tooling (CSV students).

## Risks & mitigations
- **Session-credit ambiguity** (payment ⇄ credit mapping): credit rules centralized in
  `Enrollment` entity + config per school (sessions granted per monthly fee) — phase 4 spike.
- **SMS provider (DZ)**: behind a port; ship with log/sandbox adapter, integrate provider late.
- **RTL**: enable `ar` early in phase 0 CI visual checks rather than retrofitting.
