import {
  Body, Controller, Delete, Get, Param, Patch, Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsInt, IsNumber, IsOptional, IsString, IsUUID, Max, Min, MinLength } from 'class-validator';
import { CurrentUser, RequirePermissions, SchoolId } from '../../core/auth/decorators';
import { P } from '../../core/permissions';
import { RequestUser } from '../../core/types';
import { SubjectsService } from './subjects.service';

class SubjectDto {
  @IsString() @MinLength(1) name!: string;
  @IsString() @MinLength(1) code!: string;
  @IsNumber() @Min(0) monthlyFee!: number;
  @IsOptional() @IsString() color?: string;
  @IsOptional() @IsString() icon?: string;
  @IsOptional() @IsString() levelLabel?: string;
  @IsOptional() @IsUUID() headTeacherId?: string;
}
class SubjectPatchDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() code?: string;
  @IsOptional() @IsNumber() @Min(0) monthlyFee?: number;
  @IsOptional() @IsString() color?: string;
  @IsOptional() @IsString() levelLabel?: string;
  @IsOptional() @IsUUID() headTeacherId?: string;
}
class GroupDto {
  @IsString() @MinLength(1) name!: string;
  @IsOptional() @IsInt() @Min(1) @Max(7) sessionsPerWeek?: number;
  @IsOptional() @IsInt() @Min(1) capacity?: number;
  @IsOptional() @IsNumber() @Min(0) monthlyFee?: number;
  @IsOptional() @IsUUID() defaultRoomId?: string;
}
class GroupPatchDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsInt() @Min(1) @Max(7) sessionsPerWeek?: number;
  @IsOptional() @IsInt() @Min(1) capacity?: number;
  @IsOptional() @IsNumber() @Min(0) monthlyFee?: number;
  @IsOptional() @IsUUID() defaultRoomId?: string;
}

@ApiTags('subjects')
@ApiBearerAuth()
@Controller()
export class SubjectsController {
  constructor(private readonly subjects: SubjectsService) {}

  @Get('subjects')
  @RequirePermissions(P.SUBJECTS_READ)
  list(@SchoolId() schoolId: string) {
    return this.subjects.list(schoolId);
  }

  @Post('subjects')
  @RequirePermissions(P.SUBJECTS_CREATE)
  create(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Body() dto: SubjectDto) {
    return this.subjects.createSubject(schoolId, u.userId, dto);
  }

  @Patch('subjects/:id')
  @RequirePermissions(P.SUBJECTS_UPDATE)
  update(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Param('id') id: string, @Body() dto: SubjectPatchDto) {
    return this.subjects.updateSubject(schoolId, u.userId, id, dto);
  }

  @Delete('subjects/:id')
  @RequirePermissions(P.SUBJECTS_DELETE)
  remove(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Param('id') id: string) {
    return this.subjects.deleteSubject(schoolId, u.userId, id);
  }

  @Post('subjects/:id/groups')
  @RequirePermissions(P.GROUPS_CREATE)
  createGroup(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Param('id') id: string, @Body() dto: GroupDto) {
    return this.subjects.createGroup(schoolId, u.userId, id, dto);
  }

  @Patch('groups/:id')
  @RequirePermissions(P.GROUPS_UPDATE)
  updateGroup(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Param('id') id: string, @Body() dto: GroupPatchDto) {
    return this.subjects.updateGroup(schoolId, u.userId, id, dto);
  }

  @Delete('groups/:id')
  @RequirePermissions(P.GROUPS_DELETE)
  removeGroup(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Param('id') id: string) {
    return this.subjects.deleteGroup(schoolId, u.userId, id);
  }

  @Get('groups/:id/roster')
  @RequirePermissions(P.GROUPS_READ)
  roster(@SchoolId() schoolId: string, @Param('id') id: string) {
    return this.subjects.roster(schoolId, id);
  }
}
