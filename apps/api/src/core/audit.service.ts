import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  /** Fire-and-forget audit trail entry — never fails the parent request. */
  log(args: {
    schoolId: string;
    actorId?: string;
    action: string;
    entityType: string;
    entityId?: string;
    before?: unknown;
    after?: unknown;
  }) {
    this.prisma.auditLog
      .create({
        data: {
          schoolId: args.schoolId,
          actorId: args.actorId,
          action: args.action,
          entityType: args.entityType,
          entityId: args.entityId,
          before: args.before === undefined ? undefined : (args.before as any),
          after: args.after === undefined ? undefined : (args.after as any),
        },
      })
      .catch(() => undefined);
  }
}
