import {
  Body, Controller, Delete, Get, Header, Param, Patch, Post, Query, Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  ArrayNotEmpty, IsArray, IsEmail, IsOptional, IsString, IsUUID, MinLength,
} from 'class-validator';
import { CurrentUser, RequirePermissions, SchoolId } from '../../core/auth/decorators';
import { toCsv } from '../../core/csv';
import { P } from '../../core/permissions';
import { parseListQuery, RequestUser } from '../../core/types';
import { StudentsService } from './students.service';

class CreateStudentDto {
  @IsString() @MinLength(1) firstName!: string;
  @IsString() @MinLength(1) lastName!: string;
  @IsString() level!: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsString() parentPhone?: string;
  @IsOptional() @IsArray() @IsUUID('4', { each: true }) groupIds?: string[];
}
class UpdateStudentDto {
  @IsOptional() @IsString() firstName?: string;
  @IsOptional() @IsString() lastName?: string;
  @IsOptional() @IsString() level?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsString() parentPhone?: string;
  @IsOptional() @IsArray() @IsUUID('4', { each: true }) groupIds?: string[];
}
class BulkRemindDto {
  @IsArray() @ArrayNotEmpty() @IsUUID('4', { each: true }) studentIds!: string[];
}

@ApiTags('students')
@ApiBearerAuth()
@Controller('students')
export class StudentsController {
  constructor(private readonly students: StudentsService) {}

  @Get()
  @RequirePermissions(P.STUDENTS_READ)
  list(@SchoolId() schoolId: string, @Query() query: Record<string, any>) {
    return this.students.list(schoolId, parseListQuery(query, 'name:asc'), {
      level: query.level,
      paymentStatus: query.paymentStatus,
      view: query.view,
    });
  }

  @Post()
  @RequirePermissions(P.STUDENTS_CREATE)
  create(@SchoolId() schoolId: string, @CurrentUser() user: RequestUser, @Body() dto: CreateStudentDto) {
    return this.students.create(schoolId, user.userId, dto);
  }

  @Get('export')
  @RequirePermissions(P.STUDENTS_EXPORT)
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="eleves.csv"')
  async export(@SchoolId() schoolId: string, @Query() query: Record<string, any>, @Res({ passthrough: true }) _res: Response) {
    const rows = await this.students.exportCsv(schoolId, { level: query.level, paymentStatus: query.paymentStatus, view: query.view });
    return toCsv(rows, [
      { key: 'matricule', label: 'Matricule' }, { key: 'lastName', label: 'Nom' }, { key: 'firstName', label: 'Prénom' },
      { key: 'level', label: 'Niveau' }, { key: 'phone', label: 'Téléphone' }, { key: 'parentPhone', label: 'Tél. parent' },
      { key: 'email', label: 'E-mail' }, { key: 'groups', label: 'Groupes' }, { key: 'monthlyTotal', label: 'Mensualité' },
      { key: 'paidThisMonth', label: 'Payé ce mois' }, { key: 'outstanding', label: 'Impayé' }, { key: 'paymentStatus', label: 'Statut' },
    ]);
  }

  @Post('bulk/reminders')
  @RequirePermissions(P.STUDENTS_REMIND)
  bulkRemind(@SchoolId() schoolId: string, @CurrentUser() user: RequestUser, @Body() dto: BulkRemindDto) {
    return this.students.remind(schoolId, user.userId, dto.studentIds);
  }

  @Get(':id')
  @RequirePermissions(P.STUDENTS_READ)
  getOne(@SchoolId() schoolId: string, @Param('id') id: string) {
    return this.students.getOne(schoolId, id);
  }

  @Patch(':id')
  @RequirePermissions(P.STUDENTS_UPDATE)
  update(
    @SchoolId() schoolId: string,
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: UpdateStudentDto,
  ) {
    return this.students.update(schoolId, user.userId, id, dto);
  }

  @Delete(':id')
  @RequirePermissions(P.STUDENTS_DELETE)
  remove(@SchoolId() schoolId: string, @CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.students.remove(schoolId, user.userId, id);
  }

  @Get(':id/payments')
  @RequirePermissions(P.STUDENTS_READ)
  payments(@SchoolId() schoolId: string, @Param('id') id: string, @Query() query: Record<string, any>) {
    return this.students.payments(schoolId, id, parseListQuery(query));
  }

  @Get(':id/attendance')
  @RequirePermissions(P.STUDENTS_READ)
  attendance(@SchoolId() schoolId: string, @Param('id') id: string, @Query() query: Record<string, any>) {
    return this.students.attendance(schoolId, id, parseListQuery(query));
  }

  @Get(':id/timeline')
  @RequirePermissions(P.STUDENTS_READ)
  timeline(@SchoolId() schoolId: string, @Param('id') id: string) {
    return this.students.timeline(schoolId, id);
  }

  @Post(':id/reminders')
  @RequirePermissions(P.STUDENTS_REMIND)
  remind(@SchoolId() schoolId: string, @CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.students.remind(schoolId, user.userId, [id]);
  }
}
