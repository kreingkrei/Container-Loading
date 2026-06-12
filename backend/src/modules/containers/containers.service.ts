import { Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateContainerDto } from './dto/create-container.dto';
import { UpdateContainerDto } from './dto/update-container.dto';

@Injectable()
export class ContainersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async findAll(user: { id: string; role: Role }) {
    const where =
      user.role === Role.USER
        ? { OR: [{ createdByUserId: null }, { createdByUserId: user.id }] }
        : {};
    return this.prisma.container.findMany({ where, orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: string) {
    const container = await this.prisma.container.findUnique({ where: { id } });
    if (!container) throw new NotFoundException(`Container ${id} not found`);
    return container;
  }

  async create(dto: CreateContainerDto, user: { id: string; role: Role }) {
    const container = await this.prisma.container.create({
      data: { ...dto, createdByUserId: user.id },
    });
    await this.audit.log({
      userId: user.id,
      action: 'CREATE_CONTAINER',
      entityType: 'Container',
      entityId: container.id,
      metadata: { name: container.name },
    });
    return container;
  }

  async update(id: string, dto: UpdateContainerDto, userId?: string) {
    await this.findOne(id);
    const container = await this.prisma.container.update({ where: { id }, data: dto });
    await this.audit.log({
      userId,
      action: 'UPDATE_CONTAINER',
      entityType: 'Container',
      entityId: id,
    });
    return container;
  }

  async remove(id: string, userId?: string) {
    await this.findOne(id);
    await this.prisma.container.delete({ where: { id } });
    await this.audit.log({
      userId,
      action: 'DELETE_CONTAINER',
      entityType: 'Container',
      entityId: id,
    });
    return { deleted: true };
  }
}
