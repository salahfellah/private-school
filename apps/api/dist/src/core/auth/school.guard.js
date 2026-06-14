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
Object.defineProperty(exports, "__esModule", { value: true });
exports.SchoolGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const prisma_service_1 = require("../prisma.service");
const decorators_1 = require("./decorators");
let SchoolGuard = class SchoolGuard {
    constructor(prisma, reflector) {
        this.prisma = prisma;
        this.reflector = reflector;
        this.cache = new Map();
    }
    async canActivate(ctx) {
        const skip = this.reflector.getAllAndOverride(decorators_1.IS_PUBLIC, [
            ctx.getHandler(),
            ctx.getClass(),
        ]) ||
            this.reflector.getAllAndOverride(decorators_1.NO_SCHOOL, [ctx.getHandler(), ctx.getClass()]);
        if (skip)
            return true;
        const req = ctx.switchToHttp().getRequest();
        if (!req.user)
            return true;
        const schoolId = req.headers['x-school-id'];
        if (!schoolId)
            throw new common_1.ForbiddenException('En-tête X-School-Id requis.');
        req.schoolId = schoolId;
        if (req.user.isSuperAdmin) {
            req.permissions = ['*'];
            req.roleName = 'Super Admin';
            return true;
        }
        const key = `${req.user.userId}:${schoolId}`;
        const hit = this.cache.get(key);
        if (hit && hit.expires > Date.now()) {
            req.permissions = hit.permissions;
            req.roleName = hit.roleName;
            return true;
        }
        const memberships = await this.prisma.membership.findMany({
            where: { userId: req.user.userId, schoolId, status: 'ACTIVE', deletedAt: null },
            include: {
                role: { include: { permissions: { include: { permission: true } } } },
            },
        });
        if (memberships.length === 0) {
            throw new common_1.ForbiddenException("Vous n'êtes pas membre de cet établissement.");
        }
        const permissions = [
            ...new Set(memberships.flatMap((m) => m.role.permissions.map((rp) => rp.permission.code))),
        ];
        const roleName = memberships[0].role.name;
        this.cache.set(key, { permissions, roleName, expires: Date.now() + 60_000 });
        req.permissions = permissions;
        req.roleName = roleName;
        return true;
    }
};
exports.SchoolGuard = SchoolGuard;
exports.SchoolGuard = SchoolGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        core_1.Reflector])
], SchoolGuard);
//# sourceMappingURL=school.guard.js.map