import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { UpdateShipmentDto } from './dto/update-shipment.dto';
import { AddItemToShipmentDto } from './dto/add-item.dto';
import { AddContainerToShipmentDto } from './dto/add-container.dto';

@Injectable()
export class ShipmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async findAll(user: { id: string; role: Role }) {
    const where = user.role === Role.USER ? { userId: user.id } : {};
    return this.prisma.shipment.findMany({
      where,
      include: {
        container: true,
        _count: { select: { shipmentItems: true } },
        loadingPlans: {
          orderBy: [{ containerIndex: 'asc' }, { createdAt: 'desc' }],
          take: 1,
          select: {
            id: true,
            containerId: true,
            containerIndex: true,
            volumeUtilization: true,
            weightUtilization: true,
            loadedItems: true,
            notLoadedItems: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const shipment = await this.prisma.shipment.findUnique({
      where: { id },
      include: {
        container: true,
        shipmentItems: { include: { item: true } },
        availableContainers: {
          include: { container: true },
          orderBy: { sortOrder: 'asc' },
        },
        loadingPlans: {
          orderBy: [{ containerIndex: 'asc' }, { createdAt: 'desc' }],
          include: {
            planItems: {
              include: { shipmentItem: { include: { item: true } } },
              orderBy: { loadingOrder: 'asc' },
            },
          },
        },
      },
    });
    if (!shipment) throw new NotFoundException(`Shipment ${id} not found`);
    return shipment;
  }

  async create(dto: CreateShipmentDto, user: { id: string; role: Role }) {
    const container = await this.prisma.container.findUnique({ where: { id: dto.containerId } });
    if (!container) throw new BadRequestException('Container not found');

    const shipment = await this.prisma.shipment.create({
      data: { ...dto, userId: user.id },
      include: { container: true },
    });
    await this.audit.log({
      userId: user.id,
      action: 'CREATE_SHIPMENT',
      entityType: 'Shipment',
      entityId: shipment.id,
      metadata: { name: shipment.name },
    });
    return shipment;
  }

  async update(id: string, dto: UpdateShipmentDto, user: { id: string; role: Role }) {
    const existing = await this.findOne(id);
    if (user.role === Role.USER && existing.userId !== user.id) {
      throw new ForbiddenException('Cannot update a shipment you do not own');
    }

    const { containerId, status, ...rest } = dto;
    const shipment = await this.prisma.shipment.update({
      where: { id },
      data: {
        ...rest,
        ...(status && { status: status as any }),
        ...(containerId && { container: { connect: { id: containerId } } }),
      },
      include: { container: true },
    });
    await this.audit.log({
      userId: user.id,
      action: 'UPDATE_SHIPMENT',
      entityType: 'Shipment',
      entityId: id,
    });
    return shipment;
  }

  async remove(id: string, userId?: string) {
    await this.findOne(id);
    await this.prisma.shipment.delete({ where: { id } });
    await this.audit.log({
      userId,
      action: 'DELETE_SHIPMENT',
      entityType: 'Shipment',
      entityId: id,
    });
    return { deleted: true };
  }

  async addItem(shipmentId: string, dto: AddItemToShipmentDto, userId?: string) {
    await this.findOne(shipmentId);

    const item = await this.prisma.item.findUnique({ where: { id: dto.itemId } });
    if (!item) throw new BadRequestException('Item not found');

    const existing = await this.prisma.shipmentItem.findUnique({
      where: { shipmentId_itemId: { shipmentId, itemId: dto.itemId } },
    });

    const result = existing
      ? await this.prisma.shipmentItem.update({
          where: { id: existing.id },
          data: {
            quantity: existing.quantity + dto.quantity,
            ...(dto.deliveryOrder !== undefined && { deliveryOrder: dto.deliveryOrder }),
          },
          include: { item: true },
        })
      : await this.prisma.shipmentItem.create({
          data: { shipmentId, itemId: dto.itemId, quantity: dto.quantity, deliveryOrder: dto.deliveryOrder ?? null },
          include: { item: true },
        });

    await this.audit.log({
      userId,
      action: 'ADD_SHIPMENT_ITEM',
      entityType: 'Shipment',
      entityId: shipmentId,
      metadata: { itemId: dto.itemId, quantity: dto.quantity },
    });
    return result;
  }

  async removeItem(shipmentId: string, shipmentItemId: string) {
    const si = await this.prisma.shipmentItem.findFirst({
      where: { id: shipmentItemId, shipmentId },
    });
    if (!si) throw new NotFoundException('Shipment item not found');
    return this.prisma.shipmentItem.delete({ where: { id: shipmentItemId } });
  }

  // ── Multi-container management ──────────────────────────────────────────────

  async listContainers(shipmentId: string) {
    await this.findOne(shipmentId);
    const shipment = await this.prisma.shipment.findUnique({
      where: { id: shipmentId },
      select: { containerId: true },
    });
    const additional = await this.prisma.shipmentContainer.findMany({
      where: { shipmentId },
      include: { container: true },
      orderBy: { sortOrder: 'asc' },
    });
    return { primaryContainerId: shipment!.containerId, additionalContainers: additional };
  }

  async addContainer(shipmentId: string, dto: AddContainerToShipmentDto, userId?: string) {
    await this.findOne(shipmentId);

    const container = await this.prisma.container.findUnique({ where: { id: dto.containerId } });
    if (!container) throw new BadRequestException('Container not found');

    const existing = await this.prisma.shipmentContainer.findUnique({
      where: { shipmentId_containerId: { shipmentId, containerId: dto.containerId } },
    });
    if (existing) throw new BadRequestException('Container already added to this shipment');

    const result = await this.prisma.shipmentContainer.create({
      data: { shipmentId, containerId: dto.containerId, sortOrder: dto.sortOrder ?? 0 },
      include: { container: true },
    });
    await this.audit.log({
      userId,
      action: 'ADD_SHIPMENT_CONTAINER',
      entityType: 'Shipment',
      entityId: shipmentId,
      metadata: { containerId: dto.containerId },
    });
    return result;
  }

  async removeContainer(shipmentId: string, containerId: string) {
    const sc = await this.prisma.shipmentContainer.findUnique({
      where: { shipmentId_containerId: { shipmentId, containerId } },
    });
    if (!sc) throw new NotFoundException('Container not in this shipment');
    return this.prisma.shipmentContainer.delete({
      where: { shipmentId_containerId: { shipmentId, containerId } },
    });
  }

  // ── Dashboard ───────────────────────────────────────────────────────────────

  async getDashboardStats(user: { id: string; role: Role }) {
    const planWhere = user.role === Role.USER
      ? { containerIndex: 0, shipment: { userId: user.id } }
      : { containerIndex: 0 };
    const shipmentWhere = user.role === Role.USER ? { userId: user.id } : {};

    const [totalShipments, recentPlans, avgUtilization] = await Promise.all([
      this.prisma.shipment.count({ where: shipmentWhere }),
      this.prisma.loadingPlan.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        where: planWhere,
        include: {
          shipment: {
            select: {
              name: true,
              id: true,
              status: true,
              container: { select: { name: true } },
            },
          },
        },
      }),
      this.prisma.loadingPlan.aggregate({
        where: planWhere,
        _avg: { volumeUtilization: true, weightUtilization: true },
      }),
    ]);

    return {
      totalShipments,
      recentPlans,
      avgVolumeUtilization: avgUtilization._avg.volumeUtilization || 0,
      avgWeightUtilization: avgUtilization._avg.weightUtilization || 0,
    };
  }
}
