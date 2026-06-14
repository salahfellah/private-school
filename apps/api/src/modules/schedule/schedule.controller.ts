import {
  Body, Controller, Delete, Get, Param, Patch, Post, Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { CurrentUser, RequirePermissions, SchoolId } from '../../core/auth/decorators';
import { P } from '../../core/permissions';
import { RequestUser } from '../../core/types';
import { ScheduleService } from './schedule.service';

class SlotDto {
  @IsUUID() groupId!: string;
  @IsUUID() teacherId!: string;
  @IsUUID() roomId!: string;
  @IsInt() @Min(0) @Max(6) dayOfWeek!: number;
  @IsInt() @Min(0) @Max(1439) startMin!: number;
  @IsInt() @Min(1) @Max(1440) endMin!: number;
  @IsOptional() @IsBoolean() isSupplementary?: boolean;
  @IsOptional() @IsDateString() date?: string; // 'YYYY-MM-DD' when isSupplementary
}
class SlotPatchDto {
  @IsOptional() @IsUUID() groupId?: string;
  @IsOptional() @IsUUID() teacherId?: string;
  @IsOptional() @IsUUID() roomId?: string;
  @IsOptional() @IsInt() @Min(0) @Max(6) dayOfWeek?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1439) startMin?: number;
  @IsOptional() @IsInt() @Min(1) @Max(1440) endMin?: number;
  @IsOptional() @IsBoolean() isSupplementary?: boolean;
  @IsOptional() @IsDateString() date?: string;
}

@ApiTags('schedule')
@ApiBearerAuth()
@Controller('schedule')
export class ScheduleController {
  constructor(private readonly schedule: ScheduleService) {}

  @Get('slots')
  @RequirePermissions(P.SCHEDULE_READ)
  listSlots(@SchoolId() schoolId: string, @Query() q: Record<string, string>) {
    return this.schedule.listSlots(schoolId, {
      subjectId: q.subjectId,
      groupId: q.groupId,
      teacherId: q.teacherId,
      roomId: q.roomId,
      studentId: q.studentId,
    });
  }

  @Post('slots')
  @RequirePermissions(P.SCHEDULE_CREATE)
  createSlot(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Body() dto: SlotDto) {
    return this.schedule.createSlot(schoolId, u.userId, dto);
  }

  @Patch('slots/:id')
  @RequirePermissions(P.SCHEDULE_UPDATE)
  updateSlot(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Param('id') id: string, @Body() dto: SlotPatchDto) {
    return this.schedule.updateSlot(schoolId, u.userId, id, dto);
  }

  @Delete('slots/:id')
  @RequirePermissions(P.SCHEDULE_DELETE)
  deleteSlot(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Param('id') id: string) {
    return this.schedule.deleteSlot(schoolId, u.userId, id);
  }

  @Get('conflicts')
  @RequirePermissions(P.SCHEDULE_READ)
  conflicts(@SchoolId() schoolId: string) {
    return this.schedule.listConflicts(schoolId);
  }

  @Get('sessions')
  @RequirePermissions(P.SCHEDULE_READ)
  sessions(@SchoolId() schoolId: string, @Query('date') date?: string) {
    return this.schedule.sessionsForDate(schoolId, date);
  }
}
