# 03 — Database Design (PostgreSQL)

Authoritative schema: [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma).

## 1. Conventions

- Every table: `id UUID (v4)`, `createdAt`, `updatedAt`, `deletedAt` (soft delete),
  `createdBy`, `updatedBy` (user UUIDs, no FK to keep writes cheap and survive user purges).
- Every tenant-owned table carries `schoolId` with FK + composite indexes starting with
  `schoolId`. Global tables: `User`, `Permission`, `RefreshToken`, plus `Role` rows with
  `schoolId = NULL` (system roles).
- Money: `DECIMAL(12,2)`; school-level `currency` (default DZD).
- Times-of-day as `startMin`/`endMin` (minutes since midnight) for exact overlap math;
  `dayOfWeek` 0=Sunday…6=Saturday (design week is Sun–Thu).
- Soft-deleted rows excluded by the Prisma extension; partial unique indexes
  (`WHERE "deletedAt" IS NULL`) added by SQL migration where noted (Prisma can't express
  partial uniques natively).

## 2. Entity-relationship overview

```
School ─┬─ AcademicYear
        ├─ Membership ── User ── RefreshToken / UserNotificationSetting / SavedView
        │       └─ Role ── RolePermission ── Permission
        ├─ Student ─┬─ StudentGuardian ── Guardian
        │           ├─ Enrollment ──────────────┐
        │           ├─ Invoice ── InvoiceLine ──┤(enrollment)
        │           ├─ Payment (← Invoice?)     │
        │           ├─ AttendanceRecord ────────┼── ClassSession
        │           └─ PaymentReminder          │
        ├─ Subject ── Group ────────────────────┘
        │      └─ headTeacher ─┐    └─ defaultRoom ─┐
        ├─ Teacher ────────────┴─ ScheduleSlot ─────┤── Room
        │      └─ PayrollEntry        └─ ClassSession (materialized, dated)
        ├─ Notification
        └─ AuditLog
```

## 3. Tables & key rules

| Table | Purpose / notable columns | Constraints & indexes |
|---|---|---|
| `schools` | Tenant: name, type, phone, email, address, wilaya, currency, locale, dateFormat, firstDayOfWeek, timezone, payrollCoefficient, plan | unique slug |
| `academic_years` | name "2025-2026", start/end, isActive | unique (schoolId, name) |
| `users` | email, passwordHash (bcrypt 12), names, phone, avatarUrl, locale, isSuperAdmin, lastLoginAt, twoFactorEnabled/secret | unique email (partial, not-deleted) |
| `roles` | schoolId NULL ⇒ system role; name, description, isSystem | unique (schoolId, name) |
| `permissions` | seeded catalog: code `module.action`, module, description | unique code |
| `role_permissions` | join | unique (roleId, permissionId) |
| `memberships` | user ↔ school ↔ role, status ACTIVE/SUSPENDED; links portal users (student/guardian) | unique (userId, schoolId, roleId) |
| `refresh_tokens` | tokenHash, family (rotation/reuse detection), device, ip, expiresAt, revokedAt | index (userId), unique tokenHash |
| `students` | matricule, names, email, phone, parentPhone, level, color, joinedAt, optional userId (portal), **cached rollups**: paymentStatus, monthlyTotal, paidThisMonth, outstanding (recomputed transactionally on payment/enrollment events for the list/dashboard screens) | unique (schoolId, matricule); idx (schoolId, paymentStatus), (schoolId, level), trigram idx on name for search |
| `guardians` | parent: names, phone, email, optional userId | idx (schoolId, phone) |
| `student_guardians` | relationship, isPrimary | unique (studentId, guardianId) |
| `teachers` | title, names, specialty, ratePerSession, status AVAILABLE/BUSY/ON_LEAVE, weeklyHours, phone, email, color, optional userId | idx (schoolId, status) |
| `subjects` | name, code, color, icon, monthlyFee, levelLabel, headTeacherId | unique (schoolId, code) |
| `groups` | subjectId, name, sessionsPerWeek, capacity, monthlyFee (NULL ⇒ inherit subject), defaultRoomId | unique (subjectId, name) |
| `rooms` | code, type CLASSROOM/LAB/COMPUTER_LAB/GYM/OTHER, capacity, status AVAILABLE/OCCUPIED/MAINTENANCE, equipment[] | unique (schoolId, code) |
| `enrollments` | studentId, groupId, status ACTIVE/SUSPENDED/WITHDRAWN, monthlyFee (snapshot), **sessionsRemaining**, enrolledAt, withdrawnAt | partial unique (studentId, groupId) WHERE active; idx (schoolId, status), (groupId) |
| `schedule_slots` | weekly template: groupId, teacherId, roomId, dayOfWeek, startMin/endMin, **hasConflict** flag | check endMin > startMin; idx (schoolId, dayOfWeek), (roomId, dayOfWeek), (teacherId, dayOfWeek) |
| `class_sessions` | dated instance: slotId?, groupId, teacherId, roomId, date, startMin/endMin, status SCHEDULED/ONGOING/DONE/CANCELLED, isExtra (séance supplémentaire), presentCount/totalCount rollup | unique (slotId, date); idx (schoolId, date), (teacherId, date), (groupId, date) |
| `attendance_records` | sessionId, studentId, enrollmentId, status PRESENT/LATE/ABSENT/EXCUSED, note, markedById, creditConsumed | unique (sessionId, studentId); idx (studentId, createdAt) |
| `invoices` | studentId, periodYear/periodMonth, totalAmount, paidAmount, status DRAFT/ISSUED/PARTIALLY_PAID/PAID/CANCELLED, dueDate, number | unique (schoolId, number); unique (studentId, periodYear, periodMonth); idx (schoolId, status, periodYear, periodMonth) |
| `invoice_lines` | invoiceId, enrollmentId, description, amount | idx (invoiceId) |
| `payments` | studentId, invoiceId?, enrollmentId?, amount, method CASH/CHEQUE/TRANSFER/CARD, status COMPLETED/REFUNDED/VOID, paidAt, receiptNumber, sessionsCredited, receivedById | unique (schoolId, receiptNumber); idx (schoolId, paidAt), (studentId, paidAt) |
| `payroll_entries` | teacherId, periodYear/periodMonth, sessionsCount, ratePerSession, coefficient, grossAmount, status PENDING/APPROVED/PAID, paidAt | unique (teacherId, periodYear, periodMonth) |
| `payment_reminders` | studentId, guardianId?, channel SMS/EMAIL, message, status QUEUED/SENT/FAILED, sentAt, triggeredById | idx (schoolId, status), (studentId) |
| `notifications` | userId NULL ⇒ school-wide; type, tone, icon, title, body, entityType/entityId deep-link, readAt | idx (schoolId, userId, readAt), (schoolId, createdAt) |
| `user_notification_settings` | per user×school toggles: general, attendanceAlerts, paymentReminders, weeklyReport | unique (userId, schoolId) |
| `audit_logs` | actorId, action, entityType, entityId, before/after JSONB, ip, userAgent | idx (schoolId, createdAt), (schoolId, entityType, entityId), (actorId) |
| `saved_views` | userId, screen, name, icon, filters JSONB, sortOrder, isShared | unique (userId, schoolId, screen, name) |

## 4. Integrity & performance notes

- **FKs**: all relations RESTRICT on delete (soft delete is the deletion mechanism);
  child cleanups (e.g. subject → groups) are explicit use-case steps so the design's
  warning copy stays truthful.
- **Conflict detection query** uses the (roomId, dayOfWeek) / (teacherId, dayOfWeek)
  indexes: `dayOfWeek = $d AND startMin < $end AND endMin > $start AND (roomId = $r OR teacherId = $t)`.
- **Search**: `pg_trgm` GIN indexes on `students(firstName || ' ' || lastName)` and
  `matricule` for the ⌘K palette and list search.
- **Rollups** (student payment status, session present counts) are denormalized but only
  written inside the same transaction as their source mutation — dashboards never scan
  payments at request time; finance charts aggregate via indexed period columns and are
  Redis-cached.
- **Migrations** add: partial unique indexes, check constraints
  (`amount > 0`, `capacity > 0`, `endMin > startMin`, `sessionsRemaining >= 0`), and
  trigram indexes — kept in `prisma/migrations` as raw SQL alongside generated DDL.
- **Seed** (`prisma/seed.ts`): permission catalog, 7 system roles + role-permission
  matrix (doc 05), demo tenant "Lycée Al-Farabi" mirroring the design dataset.
