import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { P } from '../lib/permissions';
import { AppShell } from './AppShell';
import { AuthLayout } from './AuthLayout';
import { PortalLayout } from './PortalLayout';
import { ProtectedRoute, PermissionRoute, NotFound } from './guards';
import { PageLoader } from '../components/ui';
import { useCan } from '../stores/auth';

const LoginPage = lazy(() => import('../features/auth/LoginPage'));
const SelectSchoolPage = lazy(() => import('../features/auth/SelectSchoolPage'));
const DashboardPage = lazy(() => import('../features/dashboard/DashboardPage'));
const StudentsListPage = lazy(() => import('../features/students/StudentsListPage'));
const StudentProfilePage = lazy(() => import('../features/students/StudentProfilePage'));
const AttendancePage = lazy(() => import('../features/attendance/AttendancePage'));
const SchedulePage = lazy(() => import('../features/schedule/SchedulePage'));
const SubjectsPage = lazy(() => import('../features/subjects/SubjectsPage'));
const TeachersPage = lazy(() => import('../features/teachers/TeachersPage'));
const RoomsPage = lazy(() => import('../features/rooms/RoomsPage'));
const FinancePage = lazy(() => import('../features/finance/FinancePage'));
const SettingsPage = lazy(() => import('../features/settings/SettingsPage'));
const AuditLogPage = lazy(() => import('../features/audit/AuditLogPage'));
const PortalHome = lazy(() => import('../features/portal/PortalHome'));
const PortalSchedule = lazy(() => import('../features/portal/PortalSchedule'));
const PortalPayments = lazy(() => import('../features/portal/PortalPayments'));
const PortalAttendance = lazy(() => import('../features/portal/PortalAttendance'));

const lazyEl = (el: JSX.Element) => <Suspense fallback={<PageLoader />}>{el}</Suspense>;
const guarded = (perm: string, el: JSX.Element) => (
  <PermissionRoute perm={perm}>{lazyEl(el)}</PermissionRoute>
);

/** Index route: admins see the dashboard, portal-only users go to /portal. */
function HomeRoute() {
  const can = useCan();
  if (can(P.DASHBOARD_READ)) return guarded(P.DASHBOARD_READ, <DashboardPage />);
  if (can(P.PORTAL_SELF_READ)) return <Navigate to="/portal" replace />;
  return guarded(P.DASHBOARD_READ, <DashboardPage />);
}

export const router = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: lazyEl(<LoginPage />) },
      { path: '/select-school', element: lazyEl(<SelectSchoolPage />) },
    ],
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <HomeRoute /> },
      { path: 'students', element: guarded(P.STUDENTS_READ, <StudentsListPage />) },
      { path: 'students/:id', element: guarded(P.STUDENTS_READ, <StudentProfilePage />) },
      { path: 'attendance', element: guarded(P.ATTENDANCE_READ, <AttendancePage />) },
      { path: 'schedule', element: guarded(P.SCHEDULE_READ, <SchedulePage />) },
      { path: 'subjects', element: guarded(P.SUBJECTS_READ, <SubjectsPage />) },
      { path: 'teachers', element: guarded(P.TEACHERS_READ, <TeachersPage />) },
      { path: 'rooms', element: guarded(P.ROOMS_READ, <RoomsPage />) },
      { path: 'finance', element: guarded(P.FINANCE_READ, <FinancePage />) },
      { path: 'settings', element: guarded(P.SETTINGS_READ, <SettingsPage />) },
      { path: 'audit', element: guarded(P.AUDIT_READ, <AuditLogPage />) },
      { path: '404', element: <NotFound /> },
      { path: '*', element: <Navigate to="/404" replace /> },
    ],
  },
  {
    path: '/portal',
    element: (
      <ProtectedRoute>
        <PermissionRoute perm={P.PORTAL_SELF_READ}>
          <PortalLayout />
        </PermissionRoute>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: lazyEl(<PortalHome />) },
      { path: 'schedule', element: lazyEl(<PortalSchedule />) },
      { path: 'payments', element: lazyEl(<PortalPayments />) },
      { path: 'attendance', element: lazyEl(<PortalAttendance />) },
    ],
  },
]);
