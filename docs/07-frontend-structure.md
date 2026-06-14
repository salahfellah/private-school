# 07 — React Project Structure (`apps/web`)

```
apps/web/
├── package.json                # react, react-router-dom, @tanstack/react-query, zustand,
│                               # react-hook-form, zod, @hookform/resolvers, axios,
│                               # tailwindcss, shadcn/ui (radix), lucide-react, i18next,
│                               # date-fns, recharts (charts match design), vitest + RTL + msw
├── vite.config.ts              # path aliases, manual chunks, proxy → api
├── tailwind.config.ts          # design tokens from Scolaris theme.css (accents, density,
│                               # radius scales, light/dark CSS variables)
├── index.html
└── src/
    ├── main.tsx
    ├── app/
    │   ├── App.tsx                      # providers: QueryClient, Router, Theme, I18n, Toaster
    │   ├── router.tsx                   # lazy routes (code splitting per feature)
    │   ├── layouts/
    │   │   ├── AppShell.tsx             # Sidebar (grouped/flat/compact) + Topbar + <Outlet/>
    │   │   ├── AuthLayout.tsx
    │   │   └── PortalLayout.tsx         # student/parent shell
    │   ├── guards/
    │   │   ├── ProtectedRoute.tsx       # auth + school selected
    │   │   └── PermissionRoute.tsx      # perm code check → 403 page
    │   └── ErrorBoundary.tsx
    │
    ├── core/
    │   ├── api/                         # axios instance: bearer header, X-School-Id,
    │   │   │                            # 401→silent refresh queue, ApiResponse unwrap
    │   │   └── query-client.ts          # defaults, error toasts, key factory [schoolId,…]
    │   ├── auth/
    │   │   ├── auth.store.ts            # zustand: user, tokens, memberships, activeSchool,
    │   │   │                            # permissions; persist; switchSchool() resets cache
    │   │   └── useCan.ts / <Can perm/>  # permission gating
    │   ├── i18n/                        # fr (default) / ar (RTL: dir switch) / en
    │   ├── theme/                       # theme store: light/dark, accent×5, density, radius,
    │   │   │                            # sidebar style (Tweaks panel parity)
    │   └── utils/                       # money/date formatters (school currency & format)
    │
    ├── components/                      # design system (shadcn base + Scolaris primitives)
    │   ├── ui/                          # shadcn: button, input, select, dialog, drawer,
    │   │                                # dropdown-menu, tabs, badge, switch, table, command…
    │   ├── data-table/                  # DataTable: sortable cols, selectable rows,
    │   │                                # sticky bulk-action bar, server pagination, skeleton
    │   ├── KpiCard.tsx                  # value, delta, foot, sparkline
    │   ├── PageHeader.tsx / PageBody.tsx
    │   ├── SavedViewsRail.tsx
    │   ├── SearchInput.tsx / Segmented.tsx / StatusBadge.tsx / PaymentBadge.tsx
    │   ├── AvatarInitials.tsx / InfoChip.tsx / EmptyState.tsx / ConfirmDialog.tsx
    │   ├── charts/                      # RevenueAreaChart (collected vs billed + tooltip),
    │   │                                # DonutChart, MiniBarChart
    │   ├── CommandPalette.tsx           # ⌘K: actions / navigation / student search
    │   └── NotificationCenter.tsx       # drawer, all/unread, mark-all-read
    │
    └── features/
        ├── auth/        pages/{LoginPage, SelectSchoolPage}; forms/; api/auth.api.ts;
        │                hooks/{useLogin,useMe}; schemas.ts
        ├── dashboard/   pages/DashboardPage
        │                components/{KpiRow, TodayPlanning, StudentAlerts, MiniRevenue,
        │                ActivityFeed, RoomOccupancy}; hooks/useDashboard (60s refetch)
        ├── students/
        │   ├── pages/{StudentsListPage, StudentProfilePage}
        │   ├── components/{StudentsTable, SavedViews, LevelFilter, BulkBar,
        │   │   profile/{IdentityCard, OverviewTab, PaymentsTab, AttendanceTab, TimelineTab}}
        │   ├── forms/StudentFormModal.tsx        # create/edit + group multi-select chips
        │   │                                     # + live monthly-fee total
        │   ├── api/students.api.ts  hooks/{useStudents,useStudent,useCreateStudent,…}
        │   └── schemas.ts  types.ts
        ├── finance/
        │   ├── pages/FinancePage                 # tabs: Overview / Payroll / Forecast
        │   ├── components/{FinanceKpis, RevenueChartCard, RevenueBySubject,
        │   │   TransactionsTable, PayrollTable, ForecastPanel, ScenarioCards}
        │   ├── forms/PaymentFormModal.tsx        # student select, subject, method,
        │   │                                     # amount + quick-amount shortcuts
        │   └── api/ hooks/ schemas.ts
        ├── schedule/
        │   ├── pages/SchedulePage                # week grid Sun–Thu 08–17h
        │   ├── components/{WeekCalendar, SessionBlock, ConflictBanner,
        │   │   SessionDetailDrawer, SubjectFilter, PrintView}
        │   └── forms/SessionFormModal.tsx        # shows conflict warnings from API
        ├── attendance/
        │   ├── pages/AttendancePage              # session rail + sticky summary + roster grid
        │   ├── components/{SessionPicker, SummaryBar, RosterGrid, MarkButtons}
        │   └── hooks/useSaveAttendance           # optimistic marks, bulk "Tout présent"
        ├── subjects/    pages/SubjectsPage (expandable cards + nested groups)
        │                forms/{SubjectFormModal (color picker), GroupFormModal}
        ├── teachers/    pages/TeachersPage (card grid); forms/TeacherFormModal
        ├── rooms/       pages/RoomsPage (status KPIs + card grid); forms/RoomFormModal
        ├── settings/    pages/SettingsPage  sections/{General, Localization, Notifications,
        │                Account, Security (PasswordModal, sessions, audit link), System,
        │                RolesPermissions (configurable RBAC editor)}
        ├── notifications/  (feed hooks shared w/ NotificationCenter)
        ├── audit/       pages/AuditLogPage
        └── portal/      pages/{PortalHome, PortalSchedule, PortalPayments, PortalAttendance}
```

## Patterns

- **Query keys**: `keys.students.list(schoolId, filters)` factories; school switch ⇒
  `queryClient.clear()`.
- **Mutations** invalidate narrowly (`students.*`, `dashboard`) and use optimistic
  updates for attendance marking; payment modal updates student rollups on success.
- **Forms**: zod schemas from `packages/shared` + RHF resolver; server 422 details mapped
  back onto fields.
- **Loading**: per-screen skeletons mirroring final layout (table rows, KPI cards,
  calendar grid); `Suspense` on lazy routes.
- **Responsive**: design's mobile patterns implemented — slide-over nav, mobile
  attendance tap-to-cycle list, stacked tables → cards under `sm`.
- **i18n**: all design strings under `fr.json` (source), `ar.json` (RTL `dir`), `en.json`;
  currency/date via school settings.
- **Testing**: vitest + Testing Library for components (DataTable, forms, guards),
  MSW-backed integration tests per feature page (list → filter → open modal → submit).
```
