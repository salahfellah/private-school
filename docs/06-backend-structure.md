# 06 — NestJS Project Structure (`apps/api`)

```
apps/api/
├── package.json                    # @nestjs/*, prisma, bullmq, ioredis, bcrypt, passport-jwt,
│                                   # class-validator, class-transformer, @nestjs/swagger,
│                                   # @nestjs/throttler, helmet, nestjs-cls, pino
├── nest-cli.json
├── tsconfig.json / tsconfig.build.json
├── .env.example                    # DATABASE_URL, REDIS_URL, JWT_*, CORS_ORIGINS, SMS_*
├── prisma/
│   ├── schema.prisma               # ✅ generated — see file
│   ├── migrations/                 # incl. raw SQL: partial uniques, checks, pg_trgm
│   └── seed.ts                     # permissions, system roles, demo tenant Al-Farabi
├── test/                           # e2e (supertest + testcontainers postgres/redis)
│   ├── auth.e2e-spec.ts
│   ├── students.e2e-spec.ts
│   ├── finance.e2e-spec.ts
│   └── …
└── src/
    ├── main.ts                     # helmet, CORS, versioning, swagger, validation pipe,
    │                               # global filter/interceptors, graceful shutdown
    ├── app.module.ts
    ├── core/                       # cross-cutting (no business rules)
    │   ├── config/                 # typed config (zod-validated env)
    │   ├── prisma/                 # PrismaService + tenancy/soft-delete client extension
    │   ├── auth/                   # strategies (jwt, refresh), guards, @CurrentUser,
    │   │                           # token service (rotation, family revocation), bcrypt
    │   ├── rbac/                   # PermissionsGuard, @RequirePermissions, permission cache
    │   ├── tenancy/                # SchoolContextGuard (X-School-Id), CLS RequestContext
    │   ├── http/                   # ApiResponse envelope interceptor, AllExceptionsFilter,
    │   │                           # ListQueryPipe (page/limit/sort/search/filter), pagination
    │   ├── audit/                  # AuditInterceptor + DomainEvent subscriber → audit_logs
    │   ├── cache/                  # RedisModule, CacheService (read-through, ns invalidation)
    │   ├── queue/                  # BullMQ registration + base processor, /jobs endpoints
    │   ├── events/                 # in-process DomainEventBus (post-commit dispatch)
    │   └── logging/                # pino, request-id
    │
    ├── modules/                    # ← one bounded-context slice per feature
    │   ├── auth/                   # login/refresh/logout/me/sessions
    │   │   ├── presentation/{controllers,dto}
    │   │   ├── application/use-cases/{login,refresh-tokens,logout,change-password,…}
    │   │   ├── domain/{entities,errors}
    │   │   └── infrastructure/prisma/
    │   ├── schools/                # tenant CRUD, settings, academic years
    │   ├── users/                  # staff users, memberships
    │   ├── rbac-admin/             # roles CRUD, permission catalog, role-permission set
    │   ├── students/
    │   │   ├── domain/
    │   │   │   ├── entities/{student,enrollment}.entity.ts      # credit invariants here
    │   │   │   ├── value-objects/{matricule,payment-status}.vo.ts
    │   │   │   └── repositories/{student,enrollment}.repository.ts
    │   │   ├── application/use-cases/
    │   │   │   ├── create-student.usecase.ts        # + initial enrollments (tx)
    │   │   │   ├── update-student.usecase.ts        # + enrollment diff
    │   │   │   ├── withdraw-student.usecase.ts      # soft delete, keep history
    │   │   │   ├── list-students.usecase.ts         # saved-view filters
    │   │   │   ├── get-student-360.usecase.ts
    │   │   │   ├── get-student-timeline.usecase.ts
    │   │   │   ├── send-reminder.usecase.ts / bulk-remind.usecase.ts
    │   │   │   ├── bulk-change-group.usecase.ts
    │   │   │   └── export-students.usecase.ts       # → reports queue
    │   │   ├── infrastructure/prisma/
    │   │   └── presentation/{controllers,dto}
    │   ├── guardians/
    │   ├── subjects/               # subjects + groups + roster
    │   ├── teachers/
    │   ├── rooms/
    │   ├── schedule/
    │   │   ├── domain/services/conflict-detector.service.ts   # pure: overlap ∧ (room ∨ teacher)
    │   │   └── application/use-cases/{create-slot, update-slot, delete-slot,
    │   │        list-week, list-conflicts, materialize-sessions, create-extra-session,
    │   │        update-session-status}
    │   ├── attendance/
    │   │   └── application/use-cases/{get-session-roster, save-attendance-sheet,
    │   │        attendance-history, attendance-stats}            # sheet save = tx + credits
    │   ├── finance/
    │   │   ├── domain/{entities: invoice, payment, payroll-entry; services:
    │   │   │    receipt-number.generator, payment-allocator, payroll-calculator}
    │   │   └── application/use-cases/{record-payment, void-payment, list-transactions,
    │   │        finance-overview, generate-invoices, payroll-period, pay-payroll-entry,
    │   │        forecast, export-report}
    │   ├── dashboard/              # aggregate query (cached) over read models
    │   ├── notifications/          # feed, read/read-all, user settings, event subscribers
    │   ├── search/                 # ⌘K endpoint (trigram queries, permission-filtered)
    │   ├── saved-views/
    │   ├── audit/                  # query side of audit_logs
    │   └── portal/                 # student/parent scoped read endpoints
    │
    └── workers/                    # BullMQ processors (same DI container)
        ├── billing.processor.ts        # monthly invoice run
        ├── sessions.processor.ts       # materialization + status flips
        ├── reminders.processor.ts      # SMS gateway adapter (port → Twilio/local DZ provider)
        ├── reports.processor.ts        # CSV/XLSX exports, weekly summary
        └── notifications.processor.ts
```

## Testing layout
- **Unit** (`*.spec.ts` colocated): domain entities/services (credit math, conflict
  detector, payroll calculator, payment allocator) and use cases with in-memory fake
  repositories — no DB.
- **Integration**: Prisma repositories against testcontainers Postgres; queue processors
  against ephemeral Redis.
- **E2E**: boot full app, seeded tenant, supertest flows per module (auth rotation/reuse,
  RBAC denials, enroll→invoice→pay→credits→attendance lifecycle, conflict creation).

## Conventions
- Repository interfaces are abstract classes (usable as Nest DI tokens).
- Use cases return domain results; controllers map to response DTOs — Prisma types never
  cross the presentation boundary.
- All mutations: single `$transaction`, domain events dispatched post-commit.
```
