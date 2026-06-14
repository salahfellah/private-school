"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FinanceController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const client_1 = require("@prisma/client");
const decorators_1 = require("../../core/auth/decorators");
const csv_1 = require("../../core/csv");
const permissions_1 = require("../../core/permissions");
const types_1 = require("../../core/types");
const finance_service_1 = require("./finance.service");
class RecordPaymentDto {
}
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], RecordPaymentDto.prototype, "studentId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], RecordPaymentDto.prototype, "enrollmentId", void 0);
__decorate([
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], RecordPaymentDto.prototype, "amount", void 0);
__decorate([
    (0, class_validator_1.IsIn)(['CASH', 'CHEQUE', 'TRANSFER', 'CARD']),
    __metadata("design:type", String)
], RecordPaymentDto.prototype, "method", void 0);
let FinanceController = class FinanceController {
    constructor(finance) {
        this.finance = finance;
    }
    overview(schoolId, range) {
        return this.finance.overview(schoolId, range || '12m');
    }
    transactions(schoolId, query) {
        return this.finance.transactions(schoolId, (0, types_1.parseListQuery)(query), { method: query.method });
    }
    async export(schoolId, query, _res) {
        const rows = await this.finance.exportCsv(schoolId, { method: query.method });
        return (0, csv_1.toCsv)(rows, [
            { key: 'receiptNumber', label: 'Reçu' }, { key: 'paidAt', label: 'Date' }, { key: 'student', label: 'Élève' },
            { key: 'matricule', label: 'Matricule' }, { key: 'subject', label: 'Matière' }, { key: 'amount', label: 'Montant' },
            { key: 'method', label: 'Mode' }, { key: 'sessionsCredited', label: 'Séances créditées' }, { key: 'status', label: 'Statut' },
        ]);
    }
    record(schoolId, u, dto) {
        return this.finance.recordPayment(schoolId, u.userId, dto);
    }
    void(schoolId, u, id) {
        return this.finance.voidPayment(schoolId, u.userId, id);
    }
    payroll(schoolId, period) {
        return this.finance.payroll(schoolId, period);
    }
    pay(schoolId, u, id) {
        return this.finance.payEntry(schoolId, u.userId, id);
    }
    forecast(schoolId) {
        return this.finance.forecast(schoolId);
    }
};
exports.FinanceController = FinanceController;
__decorate([
    (0, common_1.Get)('overview'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.FINANCE_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Query)('range')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], FinanceController.prototype, "overview", null);
__decorate([
    (0, common_1.Get)('transactions'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.FINANCE_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], FinanceController.prototype, "transactions", null);
__decorate([
    (0, common_1.Get)('transactions/export'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.FINANCE_EXPORT),
    (0, common_1.Header)('Content-Type', 'text/csv; charset=utf-8'),
    (0, common_1.Header)('Content-Disposition', 'attachment; filename="transactions.csv"'),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], FinanceController.prototype, "export", null);
__decorate([
    (0, common_1.Post)('payments'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.FINANCE_PAYMENTS_RECORD),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, RecordPaymentDto]),
    __metadata("design:returntype", void 0)
], FinanceController.prototype, "record", null);
__decorate([
    (0, common_1.Post)('payments/:id/void'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.FINANCE_PAYMENTS_VOID),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String]),
    __metadata("design:returntype", void 0)
], FinanceController.prototype, "void", null);
__decorate([
    (0, common_1.Get)('payroll'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.FINANCE_PAYROLL_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, common_1.Query)('period')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], FinanceController.prototype, "payroll", null);
__decorate([
    (0, common_1.Post)('payroll/:id/pay'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.FINANCE_PAYROLL_PAY),
    __param(0, (0, decorators_1.SchoolId)()),
    __param(1, (0, decorators_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String]),
    __metadata("design:returntype", void 0)
], FinanceController.prototype, "pay", null);
__decorate([
    (0, common_1.Get)('forecast'),
    (0, decorators_1.RequirePermissions)(permissions_1.P.FINANCE_FORECAST_READ),
    __param(0, (0, decorators_1.SchoolId)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], FinanceController.prototype, "forecast", null);
exports.FinanceController = FinanceController = __decorate([
    (0, swagger_1.ApiTags)('finance'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('finance'),
    __metadata("design:paramtypes", [finance_service_1.FinanceService])
], FinanceController);
//# sourceMappingURL=finance.controller.js.map