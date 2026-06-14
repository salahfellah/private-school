"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const jwt_1 = require("@nestjs/jwt");
const throttler_1 = require("@nestjs/throttler");
const audit_service_1 = require("./core/audit.service");
const jwt_auth_guard_1 = require("./core/auth/jwt-auth.guard");
const permissions_guard_1 = require("./core/auth/permissions.guard");
const school_guard_1 = require("./core/auth/school.guard");
const notify_service_1 = require("./core/notify.service");
const prisma_service_1 = require("./core/prisma.service");
const attendance_controller_1 = require("./modules/attendance/attendance.controller");
const auth_controller_1 = require("./modules/auth/auth.controller");
const auth_service_1 = require("./modules/auth/auth.service");
const dashboard_controller_1 = require("./modules/dashboard/dashboard.controller");
const finance_controller_1 = require("./modules/finance/finance.controller");
const finance_service_1 = require("./modules/finance/finance.service");
const platform_controllers_1 = require("./modules/platform/platform.controllers");
const portal_controller_1 = require("./modules/portal/portal.controller");
const rooms_controller_1 = require("./modules/rooms/rooms.controller");
const schedule_controller_1 = require("./modules/schedule/schedule.controller");
const schedule_service_1 = require("./modules/schedule/schedule.service");
const students_controller_1 = require("./modules/students/students.controller");
const students_service_1 = require("./modules/students/students.service");
const subjects_controller_1 = require("./modules/subjects/subjects.controller");
const subjects_service_1 = require("./modules/subjects/subjects.service");
const teachers_controller_1 = require("./modules/teachers/teachers.controller");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            jwt_1.JwtModule.register({ global: true }),
            throttler_1.ThrottlerModule.forRoot([
                {
                    ttl: Number(process.env.THROTTLE_TTL || 60) * 1000,
                    limit: Number(process.env.THROTTLE_LIMIT || 100),
                },
            ]),
        ],
        controllers: [
            auth_controller_1.AuthController,
            students_controller_1.StudentsController,
            subjects_controller_1.SubjectsController,
            teachers_controller_1.TeachersController,
            rooms_controller_1.RoomsController,
            schedule_controller_1.ScheduleController,
            attendance_controller_1.AttendanceController,
            finance_controller_1.FinanceController,
            dashboard_controller_1.DashboardController,
            platform_controllers_1.NotificationsController,
            platform_controllers_1.NotificationSettingsController,
            platform_controllers_1.SearchController,
            platform_controllers_1.SchoolsController,
            platform_controllers_1.AuditController,
            portal_controller_1.PortalController,
        ],
        providers: [
            prisma_service_1.PrismaService,
            audit_service_1.AuditService,
            notify_service_1.NotifyService,
            auth_service_1.AuthService,
            students_service_1.StudentsService,
            subjects_service_1.SubjectsService,
            teachers_controller_1.TeachersService,
            rooms_controller_1.RoomsService,
            schedule_service_1.ScheduleService,
            attendance_controller_1.AttendanceService,
            finance_service_1.FinanceService,
            dashboard_controller_1.DashboardService,
            portal_controller_1.PortalService,
            { provide: core_1.APP_GUARD, useClass: throttler_1.ThrottlerGuard },
            { provide: core_1.APP_GUARD, useClass: jwt_auth_guard_1.JwtAuthGuard },
            { provide: core_1.APP_GUARD, useClass: school_guard_1.SchoolGuard },
            { provide: core_1.APP_GUARD, useClass: permissions_guard_1.PermissionsGuard },
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map