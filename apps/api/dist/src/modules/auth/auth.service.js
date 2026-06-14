"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const bcrypt = __importStar(require("bcryptjs"));
const crypto_1 = require("crypto");
const prisma_service_1 = require("../../core/prisma.service");
const permissions_1 = require("../../core/permissions");
const sha256 = (s) => (0, crypto_1.createHash)('sha256').update(s).digest('hex');
const REFRESH_DAYS = Number(process.env.JWT_REFRESH_TTL_DAYS || 7);
let AuthService = class AuthService {
    constructor(prisma, jwt) {
        this.prisma = prisma;
        this.jwt = jwt;
    }
    async signAccess(user) {
        return this.jwt.signAsync({ sub: user.id, email: user.email, isSuperAdmin: user.isSuperAdmin }, { secret: process.env.JWT_ACCESS_SECRET, expiresIn: process.env.JWT_ACCESS_TTL || '900s' });
    }
    async issueRefresh(userId, family, deviceInfo, ip) {
        const raw = `${(0, crypto_1.randomUUID)()}.${(0, crypto_1.randomUUID)()}`;
        await this.prisma.refreshToken.create({
            data: {
                userId,
                family,
                tokenHash: sha256(raw),
                deviceInfo,
                ip,
                expiresAt: new Date(Date.now() + REFRESH_DAYS * 86_400_000),
            },
        });
        return raw;
    }
    async memberships(userId, isSuperAdmin) {
        if (isSuperAdmin) {
            const schools = await this.prisma.school.findMany({ where: { deletedAt: null } });
            return schools.map((s) => ({
                schoolId: s.id,
                schoolName: s.name,
                schoolType: s.type,
                role: 'Super Admin',
                permissions: ['*', ...permissions_1.ALL_PERMISSIONS],
            }));
        }
        const ms = await this.prisma.membership.findMany({
            where: { userId, status: 'ACTIVE', deletedAt: null },
            include: {
                school: true,
                role: { include: { permissions: { include: { permission: true } } } },
            },
        });
        return ms.map((m) => ({
            schoolId: m.schoolId,
            schoolName: m.school.name,
            schoolType: m.school.type,
            role: m.role.name,
            permissions: m.role.permissions.map((rp) => rp.permission.code),
        }));
    }
    publicUser(u) {
        return {
            id: u.id,
            email: u.email,
            firstName: u.firstName,
            lastName: u.lastName,
            phone: u.phone,
            avatarUrl: u.avatarUrl,
            locale: u.locale,
            isSuperAdmin: u.isSuperAdmin,
        };
    }
    async login(email, password, deviceInfo, ip) {
        const user = await this.prisma.user.findFirst({
            where: { email: email.toLowerCase(), deletedAt: null },
        });
        if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
            throw new common_1.UnauthorizedException('E-mail ou mot de passe incorrect.');
        }
        await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
        const accessToken = await this.signAccess(user);
        const refreshToken = await this.issueRefresh(user.id, (0, crypto_1.randomUUID)(), deviceInfo, ip);
        return {
            accessToken,
            refreshToken,
            user: this.publicUser(user),
            memberships: await this.memberships(user.id, user.isSuperAdmin),
        };
    }
    async refresh(rawToken, deviceInfo, ip) {
        const row = await this.prisma.refreshToken.findUnique({
            where: { tokenHash: sha256(rawToken) },
            include: { user: true },
        });
        if (!row)
            throw new common_1.UnauthorizedException('Refresh token inconnu.');
        if (row.revokedAt) {
            await this.prisma.refreshToken.updateMany({
                where: { family: row.family, revokedAt: null },
                data: { revokedAt: new Date() },
            });
            throw new common_1.UnauthorizedException('Réutilisation de token détectée — session révoquée.');
        }
        if (row.expiresAt < new Date())
            throw new common_1.UnauthorizedException('Refresh token expiré.');
        await this.prisma.refreshToken.update({
            where: { id: row.id },
            data: { revokedAt: new Date() },
        });
        const accessToken = await this.signAccess(row.user);
        const refreshToken = await this.issueRefresh(row.userId, row.family, deviceInfo, ip);
        return {
            accessToken,
            refreshToken,
            user: this.publicUser(row.user),
            memberships: await this.memberships(row.userId, row.user.isSuperAdmin),
        };
    }
    async logout(rawToken) {
        if (!rawToken)
            return { ok: true };
        await this.prisma.refreshToken.updateMany({
            where: { tokenHash: sha256(rawToken), revokedAt: null },
            data: { revokedAt: new Date() },
        });
        return { ok: true };
    }
    async me(userId) {
        const user = await this.prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
        if (!user)
            throw new common_1.UnauthorizedException();
        return {
            user: this.publicUser(user),
            memberships: await this.memberships(user.id, user.isSuperAdmin),
        };
    }
    async updateMe(userId, data) {
        const user = await this.prisma.user.update({
            where: { id: userId },
            data: { ...data, updatedBy: userId },
        });
        return this.publicUser(user);
    }
    async changePassword(userId, current, next) {
        const user = await this.prisma.user.findUnique({ where: { id: userId } });
        if (!user || !(await bcrypt.compare(current, user.passwordHash))) {
            throw new common_1.BadRequestException('Mot de passe actuel incorrect.');
        }
        const rounds = Number(process.env.BCRYPT_ROUNDS || 10);
        await this.prisma.user.update({
            where: { id: userId },
            data: { passwordHash: await bcrypt.hash(next, rounds), updatedBy: userId },
        });
        await this.prisma.refreshToken.updateMany({
            where: { userId, revokedAt: null },
            data: { revokedAt: new Date() },
        });
        return { ok: true };
    }
    async sessions(userId) {
        const rows = await this.prisma.refreshToken.findMany({
            where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
            orderBy: { createdAt: 'desc' },
        });
        return rows.map((r) => ({
            id: r.id,
            deviceInfo: r.deviceInfo,
            ip: r.ip,
            createdAt: r.createdAt,
            expiresAt: r.expiresAt,
        }));
    }
    async revokeSession(userId, sessionId) {
        await this.prisma.refreshToken.updateMany({
            where: { id: sessionId, userId, revokedAt: null },
            data: { revokedAt: new Date() },
        });
        return { ok: true };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        jwt_1.JwtService])
], AuthService);
//# sourceMappingURL=auth.service.js.map