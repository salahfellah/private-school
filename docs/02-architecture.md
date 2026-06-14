# 02 — System Architecture

## 1. Overview

```
┌─────────────────────────────┐      ┌──────────────────────────────────┐
│  Frontend (Vite + React TS) │ HTTPS│  Backend (NestJS, REST /api/v1)  │
│  TanStack Query · Zustand   ├─────►│  Clean Architecture / DDD        │
│  RHF + Zod · shadcn/ui      │      │  JWT + Refresh · RBAC · Swagger  │
└─────────────────────────────┘      └───────┬───────────────┬──────────┘
                                             │               │
                                     ┌───────▼─────┐   ┌─────▼─────┐
                                     │ PostgreSQL  │   │   Redis   │
                                     │ (Prisma)    │   │ cache +   │
                                     └─────────────┘   │ BullMQ    │
                                                       └───────────┘
```

Monorepo layout:

```
/
├── apps/
│   ├── api/          # NestJS backend
│   └── web/          # Vite React frontend
├── packages/
│   └── shared/       # shared TS types, permission codes, zod schemas (DTO contracts)
├── docs/             # this documentation set
└── docker-compose.yml
```

## 2. Backend — Clean Architecture / DDD

Each feature module is a **bounded-context slice** with four layers; dependencies point
inward only (domain depends on nothing):

```
apps/api/src/modules/<feature>/
├── domain/                 # Entities, value objects, domain errors, repository INTERFACES
│   ├── entities/
│   ├── value-objects/
│   └── repositories/       # e.g. student.repository.ts (abstract class = DI token)
├── application/            # Use cases (1 class = 1 transaction-scoped operation)
│   ├── use-cases/          # enroll-student.usecase.ts, record-payment.usecase.ts …
│   └── ports/              # outbound ports (NotificationPort, SmsPort, ClockPort)
├── infrastructure/         # Prisma repository implementations, external adapters
│   └── prisma/
└── presentation/           # NestJS controllers, DTOs (class-validator), mappers
    ├── controllers/
    └── dto/
```

**Domain layer rules**
- Entities are plain TS classes carrying invariants (e.g. `Enrollment.consumeSession()`
  throws `NoSessionsRemainingError`; `ScheduleSlot.overlaps(other)` implements the
  conflict rule: same day ∧ time overlap ∧ (same room ∨ same teacher)).
- Money is a `Money` value object (integer minor units, currency); time-of-day stored as
  minutes-since-midnight value object to keep overlap math exact.
- Cross-aggregate workflows communicate through **domain events** dispatched after the
  owning transaction commits (`PaymentRecorded`, `AttendanceSaved`, `EnrollmentCreated`,
  `ScheduleConflictDetected`, `SessionCreditsExhausted`) — consumed by the notifications
  and audit modules and by BullMQ producers.

**Application layer rules**
- One use case per user intention; receives a `RequestContext` (userId, schoolId,
  permissions) — never reads HTTP. All writes run inside `prisma.$transaction` exposed via
  a `UnitOfWork` port.
- Authorization is enforced twice: route guard (permission code) + use-case re-check for
  tenancy (every repository call is school-scoped).

**Infrastructure**
- Prisma repositories implement the domain interfaces and translate rows ⇄ entities
  through mappers. Soft delete and tenancy are enforced centrally by a Prisma client
  extension (`where: { schoolId, deletedAt: null }` injected; `delete` rewritten to
  `update { deletedAt, updatedBy }`).
- Redis adapters: `CacheService` (read-through, key naming `sch:{schoolId}:{domain}:{hash}`,
  invalidation on domain events) and BullMQ queues.

**Cross-cutting (apps/api/src/core/)**
- `auth/` — JWT access (15 min) + rotating refresh tokens (7 d, hashed at rest, reuse
  detection revokes the family), bcrypt(12), login throttling.
- `rbac/` — `@RequirePermissions()` decorator + guard; permission codes shared with the
  frontend from `packages/shared`.
- `tenancy/` — `X-School-Id` header validated against the user's memberships; injected
  into `RequestContext` (CLS).
- `audit/` — interceptor + event subscriber writing `AuditLog` rows (actor, action,
  entity, before/after diff, ip).
- `http/` — global exception filter, `ApiResponse<T>` envelope, pagination pipes,
  validation pipe (`whitelist`, `forbidNonWhitelisted`, `transform`).
- `queue/` — BullMQ processors: `reminders` (SMS relances), `notifications`,
  `billing` (monthly invoice generation cron), `sessions` (materialize weekly slots into
  dated sessions; mark ongoing/done), `reports` (CSV exports, weekly summary email).
- Security middleware: helmet, CORS allowlist, `@nestjs/throttler` (global +
  strict on /auth), request-id + pino structured logging.

## 3. Frontend — feature-based

```
apps/web/src/
├── app/                    # providers, router, error boundary, layout shells
├── core/                   # api client (axios + interceptors), auth store (zustand),
│                           # permission guard components, i18n (fr/ar/en + RTL), theme
├── components/             # design-system: shadcn/ui + Scolaris primitives
│   └── (DataTable, KpiCard, PageHeader, Drawer, Modal, ConfirmDialog, Badge,
│        Segmented, SavedViewsRail, CommandPalette, NotificationCenter, Charts…)
└── features/
    ├── auth/  ├── dashboard/  ├── students/  ├── finance/  ├── schedule/
    ├── attendance/  ├── subjects/  ├── teachers/  ├── rooms/  ├── settings/
    └── notifications/
        └── each: pages/ components/ forms/ hooks/ api/ types.ts schemas.ts
```

- **Server state**: TanStack Query, query keys namespaced per school
  (`[schoolId, 'students', filters]`); mutations invalidate by prefix; optimistic updates
  for attendance marking.
- **Client state**: Zustand for auth/session, active school, UI prefs (theme, accent,
  density, sidebar style — mirroring the design's Tweaks), command-palette state.
- **Forms**: React Hook Form + Zod schemas imported from `packages/shared` so client and
  server validate identically.
- **Routing**: React Router with lazy route-level code splitting; `<ProtectedRoute>`
  (authenticated) and `<PermissionRoute perm="...">` wrappers; role-specific landing
  redirects (teacher → attendance, accountant → finance, student/parent → portal profile).
- **Resilience**: route-level error boundaries, skeleton loaders matching each screen's
  layout, empty states from the design.

## 4. Multi-tenancy & scalability

- Single database, **schoolId discriminator on every tenant table** + composite indexes
  `(schoolId, …)`. Enforced by the Prisma extension, not by developer discipline.
- A user holds N memberships (school × role) → "Changer d'établissement" switches the
  `X-School-Id` header and resets query cache.
- Stateless API → horizontal scaling behind a load balancer; Redis for cache, queues and
  login throttling; heavy work (exports, billing run, reminder blasts) offloaded to BullMQ.
- Read paths use keyset or offset pagination server-side; dashboards cached 60 s per school.

## 5. Key workflows

1. **Monthly billing**: cron (1st of month) → `billing` queue → for each active enrollment
   create `Invoice` + lines → student payment status recomputed → unpaid notifications.
2. **Payment**: `RecordPaymentUseCase` (tx): create payment + receipt no. → allocate to
   invoice → add session credits → recompute status → emit `PaymentRecorded` → audit +
   notification + cache invalidation.
3. **Attendance save**: bulk upsert records (tx) → decrement credits for consumed sessions
   → emit `AttendanceSaved` (+ `SessionCreditsExhausted` per student at 0) → alerts feed.
4. **Schedule mutation**: use case runs conflict detection against the school's slots;
   conflicts are returned as structured warnings (creation allowed, flagged — as the
   design displays existing conflicts) and a notification is emitted.
5. **Session materialization**: nightly job creates dated `ClassSession` rows for the next
   7 days from `ScheduleSlot` templates; a minute-level job flips ongoing/done statuses.
