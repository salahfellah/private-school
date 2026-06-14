import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuditService } from './core/audit.service';
import { JwtAuthGuard } from './core/auth/jwt-auth.guard';
import { PermissionsGuard } from './core/auth/permissions.guard';
import { SchoolGuard } from './core/auth/school.guard';
import { NotifyService } from './core/notify.service';
import { PrismaService } from './core/prisma.service';
import { AttendanceController, AttendanceService } from './modules/attendance/attendance.controller';
import { AuthController } from './modules/auth/auth.controller';
import { AuthService } from './modules/auth/auth.service';
import { DashboardController, DashboardService } from './modules/dashboard/dashboard.controller';
import { FinanceController } from './modules/finance/finance.controller';
import { FinanceService } from './modules/finance/finance.service';
import {
  AuditController,
  NotificationSettingsController,
  NotificationsController,
  SchoolsController,
  SearchController,
} from './modules/platform/platform.controllers';
import { PortalController, PortalService } from './modules/portal/portal.controller';
import { RoomsController, RoomsService } from './modules/rooms/rooms.controller';
import { ScheduleController } from './modules/schedule/schedule.controller';
import { ScheduleService } from './modules/schedule/schedule.service';
import { StudentsController } from './modules/students/students.controller';
import { StudentsService } from './modules/students/students.service';
import { SubjectsController } from './modules/subjects/subjects.controller';
import { SubjectsService } from './modules/subjects/subjects.service';
import { TeachersController, TeachersService } from './modules/teachers/teachers.controller';

@Module({
  imports: [
    JwtModule.register({ global: true }),
    ThrottlerModule.forRoot([
      {
        ttl: Number(process.env.THROTTLE_TTL || 60) * 1000,
        limit: Number(process.env.THROTTLE_LIMIT || 100),
      },
    ]),
  ],
  controllers: [
    AuthController,
    StudentsController,
    SubjectsController,
    TeachersController,
    RoomsController,
    ScheduleController,
    AttendanceController,
    FinanceController,
    DashboardController,
    NotificationsController,
    NotificationSettingsController,
    SearchController,
    SchoolsController,
    AuditController,
    PortalController,
  ],
  providers: [
    PrismaService,
    AuditService,
    NotifyService,
    AuthService,
    StudentsService,
    SubjectsService,
    TeachersService,
    RoomsService,
    ScheduleService,
    AttendanceService,
    FinanceService,
    DashboardService,
    PortalService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: SchoolGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
