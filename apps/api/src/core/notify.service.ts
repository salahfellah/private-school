import { Injectable } from '@nestjs/common';
import { NotificationTone } from '@prisma/client';
import { PrismaService } from './prisma.service';

@Injectable()
export class NotifyService {
  constructor(private readonly prisma: PrismaService) {}

  /** Emit a school-wide (or user-targeted) notification. Fire-and-forget. */
  emit(args: {
    schoolId: string;
    userId?: string;
    type: string;
    tone?: NotificationTone;
    icon?: string;
    title: string;
    body: string;
    entityType?: string;
    entityId?: string;
  }) {
    this.prisma.notification
      .create({
        data: {
          schoolId: args.schoolId,
          userId: args.userId,
          type: args.type,
          tone: args.tone || 'INFO',
          icon: args.icon,
          title: args.title,
          body: args.body,
          entityType: args.entityType,
          entityId: args.entityId,
        },
      })
      .catch(() => undefined);
  }
}
