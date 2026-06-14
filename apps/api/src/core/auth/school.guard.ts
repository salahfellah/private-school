import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma.service';
import type { AppRequest } from '../types';
import { IS_PUBLIC, NO_SCHOOL } from './decorators';

interface CacheEntry {
  permissions: string[];
  roleName: string;
  expires: number;
}

/**
 * Resolves the active tenant from the X-School-Id header, validates the
 * caller's membership and attaches the effective permission set.
 */
@Injectable()
export class SchoolGuard implements CanActivate {
  private cache = new Map<string, CacheEntry>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const skip = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      ctx.getHandler(),
      ctx.getClass(),
    ]) ||
      this.reflector.getAllAndOverride<boolean>(NO_SCHOOL, [ctx.getHandler(), ctx.getClass()]);
    if (skip) return true;

    const req = ctx.switchToHttp().getRequest<AppRequest>();
    if (!req.user) return true; // JwtAuthGuard already rejected if needed

    const schoolId = req.headers['x-school-id'] as string | undefined;
    if (!schoolId) throw new ForbiddenException('En-tête X-School-Id requis.');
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
      throw new ForbiddenException("Vous n'êtes pas membre de cet établissement.");
    }
    const permissions = [
      ...new Set(
        memberships.flatMap((m) => m.role.permissions.map((rp) => rp.permission.code)),
      ),
    ];
    const roleName = memberships[0].role.name;
    this.cache.set(key, { permissions, roleName, expires: Date.now() + 60_000 });
    req.permissions = permissions;
    req.roleName = roleName;
    return true;
  }
}
