import {
  Body, ConflictException, Controller, Delete, Get, Injectable, NotFoundException,
  Param, Patch, Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsArray, IsIn, IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { AuditService } from '../../core/audit.service';
import { CurrentUser, RequirePermissions, SchoolId } from '../../core/auth/decorators';
import { P } from '../../core/permissions';
import { PrismaService } from '../../core/prisma.service';
import { RequestUser } from '../../core/types';

const ROOM_TYPES = ['CLASSROOM', 'LAB', 'COMPUTER_LAB', 'GYM', 'OTHER'] as const;
const ROOM_STATUSES = ['AVAILABLE', 'OCCUPIED', 'MAINTENANCE'] as const;

class RoomDto {
  @IsString() @MinLength(1) code!: string;
  @IsInt() @Min(1) capacity!: number;
  @IsOptional() @IsIn(ROOM_TYPES as unknown as string[]) type?: (typeof ROOM_TYPES)[number];
  @IsOptional() @IsIn(ROOM_STATUSES as unknown as string[]) status?: (typeof ROOM_STATUSES)[number];
  @IsOptional() @IsArray() @IsString({ each: true }) equipment?: string[];
}
class RoomPatchDto {
  @IsOptional() @IsString() code?: string;
  @IsOptional() @IsInt() @Min(1) capacity?: number;
  @IsOptional() @IsIn(ROOM_TYPES as unknown as string[]) type?: (typeof ROOM_TYPES)[number];
  @IsOptional() @IsIn(ROOM_STATUSES as unknown as string[]) status?: (typeof ROOM_STATUSES)[number];
  @IsOptional() @IsArray() @IsString({ each: true }) equipment?: string[];
}

@Injectable()
export class RoomsService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  list(schoolId: string) {
    return this.prisma.room.findMany({
      where: { schoolId, deletedAt: null },
      orderBy: { code: 'asc' },
    });
  }

  async create(schoolId: string, actorId: string, dto: RoomDto) {
    const dup = await this.prisma.room.findFirst({ where: { schoolId, code: dto.code, deletedAt: null } });
    if (dup) throw new ConflictException('Ce code de salle existe déjà.');
    const r = await this.prisma.room.create({
      data: { schoolId, ...dto, equipment: dto.equipment || [], createdBy: actorId },
    });
    this.audit.log({ schoolId, actorId, action: 'room.create', entityType: 'Room', entityId: r.id, after: dto });
    return r;
  }

  async update(schoolId: string, actorId: string, id: string, dto: RoomPatchDto) {
    const before = await this.prisma.room.findFirst({ where: { id, schoolId, deletedAt: null } });
    if (!before) throw new NotFoundException('Salle introuvable.');
    const r = await this.prisma.room.update({ where: { id }, data: { ...dto, updatedBy: actorId } });
    this.audit.log({ schoolId, actorId, action: 'room.update', entityType: 'Room', entityId: id, before, after: dto });
    return r;
  }

  async remove(schoolId: string, actorId: string, id: string) {
    const room = await this.prisma.room.findFirst({ where: { id, schoolId, deletedAt: null } });
    if (!room) throw new NotFoundException('Salle introuvable.');
    const slots = await this.prisma.scheduleSlot.count({ where: { roomId: id, deletedAt: null } });
    if (slots > 0) {
      throw new ConflictException(
        `${slots} séance(s) se déroulent dans cette salle. Réaffectez-les d'abord.`,
      );
    }
    await this.prisma.room.update({ where: { id }, data: { deletedAt: new Date(), updatedBy: actorId } });
    this.audit.log({ schoolId, actorId, action: 'room.delete', entityType: 'Room', entityId: id });
    return { ok: true };
  }
}

@ApiTags('rooms')
@ApiBearerAuth()
@Controller('rooms')
export class RoomsController {
  constructor(private readonly rooms: RoomsService) {}

  @Get()
  @RequirePermissions(P.ROOMS_READ)
  list(@SchoolId() schoolId: string) {
    return this.rooms.list(schoolId);
  }

  @Post()
  @RequirePermissions(P.ROOMS_CREATE)
  create(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Body() dto: RoomDto) {
    return this.rooms.create(schoolId, u.userId, dto);
  }

  @Patch(':id')
  @RequirePermissions(P.ROOMS_UPDATE)
  update(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Param('id') id: string, @Body() dto: RoomPatchDto) {
    return this.rooms.update(schoolId, u.userId, id, dto);
  }

  @Delete(':id')
  @RequirePermissions(P.ROOMS_DELETE)
  remove(@SchoolId() schoolId: string, @CurrentUser() u: RequestUser, @Param('id') id: string) {
    return this.rooms.remove(schoolId, u.userId, id);
  }
}
