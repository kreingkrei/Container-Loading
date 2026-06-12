import { Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';

@Injectable()
export class ItemsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async findAll(user: { id: string; role: Role }) {
    const where =
      user.role === Role.USER
        ? { OR: [{ createdByUserId: null }, { createdByUserId: user.id }] }
        : {};
    return this.prisma.item.findMany({ where, orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: string) {
    const item = await this.prisma.item.findUnique({ where: { id } });
    if (!item) throw new NotFoundException(`Item ${id} not found`);
    return item;
  }

  async create(dto: CreateItemDto, user: { id: string; role: Role }) {
    const item = await this.prisma.item.create({
      data: { ...dto, createdByUserId: user.id },
    });
    await this.audit.log({
      userId: user.id,
      action: 'CREATE_ITEM',
      entityType: 'Item',
      entityId: item.id,
      metadata: { name: item.name },
    });
    return item;
  }

  async update(id: string, dto: UpdateItemDto, userId?: string) {
    await this.findOne(id);
    const item = await this.prisma.item.update({ where: { id }, data: dto });
    await this.audit.log({
      userId,
      action: 'UPDATE_ITEM',
      entityType: 'Item',
      entityId: id,
    });
    return item;
  }

  async remove(id: string, userId?: string) {
    await this.findOne(id);
    await this.prisma.item.delete({ where: { id } });
    await this.audit.log({
      userId,
      action: 'DELETE_ITEM',
      entityType: 'Item',
      entityId: id,
    });
    return { deleted: true };
  }
}
