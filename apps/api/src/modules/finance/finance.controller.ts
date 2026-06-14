import { Body, Controller, Get, Header, Param, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsNumber, IsOptional, IsUUID, Min } from 'class-validator';
import { PaymentMethod } from '@prisma/client';
import { CurrentUser, RequirePermissions, SchoolId } from '../../core/auth/decorators';
import { toCsv } from '../../core/csv';
import { P } from '../../core/permissions';
import { parseListQuery, RequestUser } from '../../core/types';
import { FinanceService } from './finance.service';

class RecordPaymentDto {
  @IsUUID() studentId!: string;
  @IsOptional() @IsUUID() enrollmentId?: string;
  @IsNumber() @Min(1) amount!: number;
  @IsIn(['CASH', 'CHEQUE', 'TRANSFER', 'CARD']) method!: PaymentMethod;
}

@ApiTags('finance')
@ApiBearerAuth()
@Controller('finance')
export class FinanceController {
  constructor(private readonly finance: FinanceService) {}

  @Get('overview')
  @RequirePermissions(P.FINANCE_READ)
  overview(@SchoolId() schoolId: string, @Query('range') range?: '6m' | '12m' | 'year') {
    return this.finance.overview(schoolId, range || '12m');
  }

  @Get('transactions')
  @RequirePermissions(P.FINANCE_READ)
  transactions(@SchoolId() schoolId: string, @Query() query: Record<string, any>) {
    return this.finance.transactions(schoolId, parseListQuery(query), { method: query.method });
  }

  @Get('transactions/export')
  @RequirePermissions(P.FINANCE_EXPORT)
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="transactions.csv"')
  async export(@SchoolId() schoolId: string, @Query() query: Record<string, any>, @Res({ passthrough: true }) _res: Response) {
    const rows = await this.finance.exportCsv(schoolId, { method: query.method });
    return toCsv(rows, [
      { key: 'receiptNumber', label: 'Reçu' }, { key: 'paidAt', label: 'Date' }, { key: 'student', label: 'Élève' },
      { key: 'matricule', label: 'Matricule' }, { key: 'subject', label: 'Matière' }, { key: 'amount', label: 'Montant' },
      { key: 'method', label: 'Mode' }, { key: 'sessionsCredited', label: 'Séances créditées' }, { key: 'status', label: 'Statut' },
    ]);
  }

  @Post('payments')
  @RequirePermissions(P.FINANCE_PAYMENTS_RECORD)
  record(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Body() dto: RecordPaymentDto) {
    return this.finance.recordPayment(schoolId, u.userId, dto);
  }

  @Post('payments/:id/void')
  @RequirePermissions(P.FINANCE_PAYMENTS_VOID)
  void(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Param('id') id: string) {
    return this.finance.voidPayment(schoolId, u.userId, id);
  }

  @Get('payroll')
  @RequirePermissions(P.FINANCE_PAYROLL_READ)
  payroll(@SchoolId() schoolId: string, @Query('period') period?: string) {
    return this.finance.payroll(schoolId, period);
  }

  @Post('payroll/:id/pay')
  @RequirePermissions(P.FINANCE_PAYROLL_PAY)
  pay(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Param('id') id: string) {
    return this.finance.payEntry(schoolId, u.userId, id);
  }

  @Get('forecast')
  @RequirePermissions(P.FINANCE_FORECAST_READ)
  forecast(@SchoolId() schoolId: string) {
    return this.finance.forecast(schoolId);
  }
}
