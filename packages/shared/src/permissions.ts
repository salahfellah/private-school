/**
 * Permission catalog — single source of truth for API guards
 * (@RequirePermissions) and frontend gating (<Can/>, <PermissionRoute/>).
 * Seeded into the `permissions` table by prisma/seed.ts.
 */
export const PERMISSIONS = {
  // platform (Super Admin)
  PLATFORM_SCHOOLS_MANAGE: 'platform.schools.manage',

  // school
  SCHOOLS_READ: 'schools.read',
  SCHOOLS_UPDATE: 'schools.update',

  // users & roles
  USERS_READ: 'users.read',
  USERS_CREATE: 'users.create',
  USERS_UPDATE: 'users.update',
  USERS_DELETE: 'users.delete',
  ROLES_MANAGE: 'roles.manage',

  // students
  STUDENTS_READ: 'students.read',
  STUDENTS_CREATE: 'students.create',
  STUDENTS_UPDATE: 'students.update',
  STUDENTS_DELETE: 'students.delete',
  STUDENTS_EXPORT: 'students.export',
  STUDENTS_REMIND: 'students.remind',

  // guardians
  GUARDIANS_READ: 'guardians.read',
  GUARDIANS_MANAGE: 'guardians.manage',

  // academics
  SUBJECTS_READ: 'subjects.read',
  SUBJECTS_CREATE: 'subjects.create',
  SUBJECTS_UPDATE: 'subjects.update',
  SUBJECTS_DELETE: 'subjects.delete',
  GROUPS_READ: 'groups.read',
  GROUPS_CREATE: 'groups.create',
  GROUPS_UPDATE: 'groups.update',
  GROUPS_DELETE: 'groups.delete',

  // resources
  TEACHERS_READ: 'teachers.read',
  TEACHERS_CREATE: 'teachers.create',
  TEACHERS_UPDATE: 'teachers.update',
  TEACHERS_DELETE: 'teachers.delete',
  ROOMS_READ: 'rooms.read',
  ROOMS_CREATE: 'rooms.create',
  ROOMS_UPDATE: 'rooms.update',
  ROOMS_DELETE: 'rooms.delete',

  // schedule
  SCHEDULE_READ: 'schedule.read',
  SCHEDULE_CREATE: 'schedule.create',
  SCHEDULE_UPDATE: 'schedule.update',
  SCHEDULE_DELETE: 'schedule.delete',
  SCHEDULE_RESOLVE_CONFLICTS: 'schedule.resolve_conflicts',

  // attendance
  ATTENDANCE_READ: 'attendance.read',
  ATTENDANCE_MARK: 'attendance.mark',
  ATTENDANCE_HISTORY: 'attendance.history',

  // finance
  FINANCE_READ: 'finance.read',
  FINANCE_PAYMENTS_RECORD: 'finance.payments.record',
  FINANCE_PAYMENTS_VOID: 'finance.payments.void',
  FINANCE_INVOICES_MANAGE: 'finance.invoices.manage',
  FINANCE_PAYROLL_READ: 'finance.payroll.read',
  FINANCE_PAYROLL_PAY: 'finance.payroll.pay',
  FINANCE_FORECAST_READ: 'finance.forecast.read',
  FINANCE_EXPORT: 'finance.export',

  // platform features
  DASHBOARD_READ: 'dashboard.read',
  NOTIFICATIONS_READ: 'notifications.read',
  SEARCH_READ: 'search.read',
  AUDIT_READ: 'audit.read',
  SETTINGS_READ: 'settings.read',
  SETTINGS_UPDATE: 'settings.update',

  // portal (student / parent self-scope)
  PORTAL_SELF_READ: 'portal.self.read',
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const SYSTEM_ROLES = {
  SUPER_ADMIN: 'Super Admin',
  SCHOOL_DIRECTOR: 'School Director',
  ACADEMIC_MANAGER: 'Academic Manager',
  TEACHER: 'Teacher',
  ACCOUNTANT: 'Accountant',
  STUDENT: 'Student',
  PARENT: 'Parent',
} as const;

const P = PERMISSIONS;
const ALL_SCHOOL_PERMISSIONS = Object.values(P).filter(
  (c) => c !== P.PLATFORM_SCHOOLS_MANAGE,
);

/** Seed matrix — see docs/05-rbac-matrix.md. Row-level scoping (own sessions,
 *  own children…) is enforced in use cases, not by these codes. */
export const SYSTEM_ROLE_PERMISSIONS: Record<
  (typeof SYSTEM_ROLES)[keyof typeof SYSTEM_ROLES],
  readonly PermissionCode[]
> = {
  [SYSTEM_ROLES.SUPER_ADMIN]: Object.values(P),
  [SYSTEM_ROLES.SCHOOL_DIRECTOR]: ALL_SCHOOL_PERMISSIONS,
  [SYSTEM_ROLES.ACADEMIC_MANAGER]: [
    P.SCHOOLS_READ, P.DASHBOARD_READ, P.NOTIFICATIONS_READ, P.SEARCH_READ,
    P.SETTINGS_READ,
    P.STUDENTS_READ, P.STUDENTS_CREATE, P.STUDENTS_UPDATE, P.STUDENTS_DELETE,
    P.STUDENTS_EXPORT, P.STUDENTS_REMIND,
    P.GUARDIANS_READ, P.GUARDIANS_MANAGE,
    P.SUBJECTS_READ, P.SUBJECTS_CREATE, P.SUBJECTS_UPDATE, P.SUBJECTS_DELETE,
    P.GROUPS_READ, P.GROUPS_CREATE, P.GROUPS_UPDATE, P.GROUPS_DELETE,
    P.TEACHERS_READ, P.TEACHERS_CREATE, P.TEACHERS_UPDATE, P.TEACHERS_DELETE,
    P.ROOMS_READ, P.ROOMS_CREATE, P.ROOMS_UPDATE, P.ROOMS_DELETE,
    P.SCHEDULE_READ, P.SCHEDULE_CREATE, P.SCHEDULE_UPDATE, P.SCHEDULE_DELETE,
    P.SCHEDULE_RESOLVE_CONFLICTS,
    P.ATTENDANCE_READ, P.ATTENDANCE_MARK, P.ATTENDANCE_HISTORY,
    P.FINANCE_READ,
  ],
  [SYSTEM_ROLES.TEACHER]: [
    P.DASHBOARD_READ, P.NOTIFICATIONS_READ, P.SEARCH_READ,
    P.STUDENTS_READ, P.SUBJECTS_READ, P.GROUPS_READ, P.TEACHERS_READ,
    P.ROOMS_READ, P.SCHEDULE_READ,
    P.ATTENDANCE_READ, P.ATTENDANCE_MARK, P.ATTENDANCE_HISTORY,
    P.FINANCE_PAYROLL_READ,
  ],
  [SYSTEM_ROLES.ACCOUNTANT]: [
    P.DASHBOARD_READ, P.NOTIFICATIONS_READ, P.SEARCH_READ,
    P.STUDENTS_READ, P.STUDENTS_EXPORT, P.STUDENTS_REMIND,
    P.GUARDIANS_READ, P.SUBJECTS_READ, P.GROUPS_READ, P.TEACHERS_READ,
    P.SCHEDULE_READ, P.ATTENDANCE_HISTORY,
    P.FINANCE_READ, P.FINANCE_PAYMENTS_RECORD, P.FINANCE_PAYMENTS_VOID,
    P.FINANCE_INVOICES_MANAGE, P.FINANCE_PAYROLL_READ, P.FINANCE_PAYROLL_PAY,
    P.FINANCE_FORECAST_READ, P.FINANCE_EXPORT,
  ],
  [SYSTEM_ROLES.STUDENT]: [P.PORTAL_SELF_READ, P.NOTIFICATIONS_READ],
  [SYSTEM_ROLES.PARENT]: [P.PORTAL_SELF_READ, P.NOTIFICATIONS_READ],
};
