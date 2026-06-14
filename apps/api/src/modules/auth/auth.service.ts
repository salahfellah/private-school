import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomUUID } from 'crypto';
import { PrismaService } from '../../core/prisma.service';
import { ALL_PERMISSIONS } from '../../core/permissions';

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
const REFRESH_DAYS = Number(process.env.JWT_REFRESH_TTL_DAYS || 7);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  private async signAccess(user: { id: string; email: string; isSuperAdmin: boolean }) {
    return this.jwt.signAsync(
      { sub: user.id, email: user.email, isSuperAdmin: user.isSuperAdmin },
      { secret: process.env.JWT_ACCESS_SECRET, expiresIn: process.env.JWT_ACCESS_TTL || '900s' },
    );
  }

  private async issueRefresh(userId: string, family: string, deviceInfo?: string, ip?: string) {
    const raw = `${randomUUID()}.${randomUUID()}`;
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

  private async memberships(userId: string, isSuperAdmin: boolean) {
    if (isSuperAdmin) {
      const schools = await this.prisma.school.findMany({ where: { deletedAt: null } });
      return schools.map((s) => ({
        schoolId: s.id,
        schoolName: s.name,
        schoolType: s.type,
        role: 'Super Admin',
        permissions: ['*', ...ALL_PERMISSIONS],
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

  private publicUser(u: any) {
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

  async login(email: string, password: string, deviceInfo?: string, ip?: string) {
    const user = await this.prisma.user.findFirst({
      where: { email: email.toLowerCase(), deletedAt: null },
    });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('E-mail ou mot de passe incorrect.');
    }
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const accessToken = await this.signAccess(user);
    const refreshToken = await this.issueRefresh(user.id, randomUUID(), deviceInfo, ip);
    return {
      accessToken,
      refreshToken,
      user: this.publicUser(user),
      memberships: await this.memberships(user.id, user.isSuperAdmin),
    };
  }

  async refresh(rawToken: string, deviceInfo?: string, ip?: string) {
    const row = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(rawToken) },
      include: { user: true },
    });
    if (!row) throw new UnauthorizedException('Refresh token inconnu.');
    if (row.revokedAt) {
      // Reuse detected → revoke whole family.
      await this.prisma.refreshToken.updateMany({
        where: { family: row.family, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Réutilisation de token détectée — session révoquée.');
    }
    if (row.expiresAt < new Date()) throw new UnauthorizedException('Refresh token expiré.');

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

  async logout(rawToken?: string) {
    if (!rawToken) return { ok: true };
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: sha256(rawToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { ok: true };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
    if (!user) throw new UnauthorizedException();
    return {
      user: this.publicUser(user),
      memberships: await this.memberships(user.id, user.isSuperAdmin),
    };
  }

  async updateMe(userId: string, data: { firstName?: string; lastName?: string; phone?: string; locale?: string; avatarUrl?: string }) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { ...data, updatedBy: userId },
    });
    return this.publicUser(user);
  }

  async changePassword(userId: string, current: string, next: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !(await bcrypt.compare(current, user.passwordHash))) {
      throw new BadRequestException('Mot de passe actuel incorrect.');
    }
    const rounds = Number(process.env.BCRYPT_ROUNDS || 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await bcrypt.hash(next, rounds), updatedBy: userId },
    });
    // Revoke every refresh token: force re-login elsewhere.
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { ok: true };
  }

  async sessions(userId: string) {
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

  async revokeSession(userId: string, sessionId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { ok: true };
  }
}
