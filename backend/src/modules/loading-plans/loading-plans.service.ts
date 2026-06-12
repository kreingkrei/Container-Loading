import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { runPackingAlgorithm, ItemInput, PlacedItem } from './optimizer/packing.algorithm';
import { calculateRisk } from './optimizer/risk.calculator';

@Injectable()
export class LoadingPlansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // ── Visualization metadata (computed, not stored) ─────────────────────────

  private buildVisualization(
    plan: {
      centerX: number | null;
      centerY: number | null;
      centerZ: number | null;
      weightLeft: number | null;
      weightRight: number | null;
      weightFront: number | null;
      weightRear: number | null;
      planItems: Array<{
        isLoaded: boolean;
        loadingOrder: number;
        shipmentItem: { item: { name: string; weight: number; color: string | null } };
      }>;
    },
    container: { length: number; width: number; height: number },
  ) {
    const containerCenter = {
      x: container.length / 2,
      y: container.height / 2,
      z: container.width / 2,
    };

    const centerOfGravityOffset =
      plan.centerX != null
        ? {
            x: +((plan.centerX - containerCenter.x).toFixed(1)),
            y: +((plan.centerY! - containerCenter.y).toFixed(1)),
            z: +((plan.centerZ! - containerCenter.z).toFixed(1)),
          }
        : null;

    const lrTotal = (plan.weightLeft ?? 0) + (plan.weightRight ?? 0);
    const frTotal = (plan.weightFront ?? 0) + (plan.weightRear ?? 0);
    const weightBalancePercent =
      lrTotal > 0
        ? {
            left: Math.round(((plan.weightLeft ?? 0) / lrTotal) * 100),
            right: Math.round(((plan.weightRight ?? 0) / lrTotal) * 100),
            front: frTotal > 0 ? Math.round(((plan.weightFront ?? 0) / frTotal) * 100) : 50,
            rear: frTotal > 0 ? Math.round(((plan.weightRear ?? 0) / frTotal) * 100) : 50,
          }
        : null;

    const loadedItems = plan.planItems.filter((pi) => pi.isLoaded);
    const weights = loadedItems.map((pi) => pi.shipmentItem.item.weight).filter((w) => w > 0);
    const itemWeightRange =
      weights.length > 0
        ? { min: Math.min(...weights), max: Math.max(...weights) }
        : { min: 0, max: 0 };

    const heaviestItems = [...loadedItems]
      .sort((a, b) => b.shipmentItem.item.weight - a.shipmentItem.item.weight)
      .slice(0, 3)
      .map((pi) => ({
        name: pi.shipmentItem.item.name,
        weight: pi.shipmentItem.item.weight,
      }));

    const sequenceSteps = [...loadedItems]
      .sort((a, b) => a.loadingOrder - b.loadingOrder)
      .map((pi) => ({
        step: pi.loadingOrder,
        name: pi.shipmentItem.item.name,
        color: pi.shipmentItem.item.color,
      }));

    return {
      containerCenter,
      centerOfGravityOffset,
      weightBalancePercent,
      itemWeightRange,
      heaviestItems,
      sequenceSteps,
    };
  }

  // ── Queries ───────────────────────────────────────────────────────────────

  async findByShipment(shipmentId: string) {
    return this.prisma.loadingPlan.findMany({
      where: { shipmentId },
      include: {
        planItems: {
          include: { shipmentItem: { include: { item: true } } },
          orderBy: { loadingOrder: 'asc' },
        },
      },
      orderBy: [{ containerIndex: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async findOne(id: string) {
    const plan = await this.prisma.loadingPlan.findUnique({
      where: { id },
      include: {
        shipment: { include: { container: true } },
        planItems: {
          include: { shipmentItem: { include: { item: true } } },
          orderBy: { loadingOrder: 'asc' },
        },
      },
    });
    if (!plan) throw new NotFoundException(`Loading plan ${id} not found`);

    const container = (plan as any).shipment?.container;
    return {
      ...plan,
      visualization: container ? this.buildVisualization(plan as any, container) : null,
    };
  }

  // ── Optimize ──────────────────────────────────────────────────────────────

  async optimize(shipmentId: string, userId?: string) {
    const shipment = await this.prisma.shipment.findUnique({
      where: { id: shipmentId },
      include: {
        container: true,
        shipmentItems: { include: { item: true } },
        availableContainers: {
          include: { container: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    if (!shipment) throw new NotFoundException(`Shipment ${shipmentId} not found`);
    if (!shipment.shipmentItems.length) {
      throw new BadRequestException('Shipment has no items to optimize');
    }

    const primaryContainer = shipment.container;
    const additionalContainers = shipment.availableContainers
      .filter((sc) => sc.containerId !== primaryContainer.id)
      .map((sc) => sc.container);
    const containerList = [primaryContainer, ...additionalContainers];

    const baseItems: ItemInput[] = shipment.shipmentItems.map((si) => ({
      id: si.item.id,
      shipmentItemId: si.id,
      name: si.item.name,
      length: si.item.length,
      width: si.item.width,
      height: si.item.height,
      weight: si.item.weight,
      quantity: si.quantity,
      canRotate: si.item.canRotate,
      canStack: si.item.canStack,
      fragile: si.item.fragile,
      heavy: si.item.heavy,
      keepUpright: si.item.keepUpright,
      stackLimit: si.item.stackLimit,
      priority: si.item.priority,
      deliveryOrder: si.deliveryOrder,
    }));

    interface PlanData {
      containerIndex: number;
      containerId: string;
      container: typeof primaryContainer;
      result: ReturnType<typeof runPackingAlgorithm>;
    }

    const planResults: PlanData[] = [];
    let remainingItems: ItemInput[] = baseItems;

    for (let ci = 0; ci < containerList.length && remainingItems.length > 0; ci++) {
      const container = containerList[ci];
      const result = runPackingAlgorithm(
        { length: container.length, width: container.width, height: container.height, maxWeight: container.maxWeight },
        remainingItems,
      );

      planResults.push({ containerIndex: ci, containerId: container.id, container, result });

      const loadedCounts = new Map<string, number>();
      for (const p of result.loaded) {
        loadedCounts.set(p.shipmentItemId, (loadedCounts.get(p.shipmentItemId) ?? 0) + 1);
      }
      const notLoadedIds = new Set(result.notLoaded.map((p) => p.shipmentItemId));

      remainingItems = remainingItems
        .map((item): ItemInput | null => {
          if (!notLoadedIds.has(item.shipmentItemId)) return null;
          const loadedCount = loadedCounts.get(item.shipmentItemId) ?? 0;
          const remaining = item.quantity - loadedCount;
          return remaining > 0 ? { ...item, quantity: remaining } : null;
        })
        .filter((item): item is ItemInput => item !== null);
    }

    await this.prisma.loadingPlan.deleteMany({ where: { shipmentId } });

    const createdPlans = await Promise.all(
      planResults.map(({ containerIndex, containerId, container, result }) => {
        // Build item map for risk calculation
        const itemMap = new Map<string, ItemInput>();
        for (const item of baseItems) itemMap.set(item.shipmentItemId, item);

        const risk = calculateRisk(
          result.loaded,
          result.notLoaded,
          itemMap,
          container,
          {
            weightLeft: result.weightLeft,
            weightRight: result.weightRight,
            weightFront: result.weightFront,
            weightRear: result.weightRear,
            centerX: result.centerX,
            centerY: result.centerY,
            centerZ: result.centerZ,
          },
        );

        return this.prisma.loadingPlan.create({
          data: {
            shipmentId,
            containerId,
            containerIndex,
            volumeUtilization: result.volumeUtilization,
            weightUtilization: result.weightUtilization,
            totalItems: result.totalItems,
            loadedItems: result.loadedCount,
            notLoadedItems: result.notLoadedCount,
            centerX: result.centerX,
            centerY: result.centerY,
            centerZ: result.centerZ,
            weightLeft: result.weightLeft,
            weightRight: result.weightRight,
            weightFront: result.weightFront,
            weightRear: result.weightRear,
            riskLevel: risk.riskLevel,
            overallRiskScore: risk.overallRiskScore,
            weightBalanceScore: risk.weightBalanceScore,
            centerOfGravityScore: risk.centerOfGravityScore,
            stackSafetyScore: risk.stackSafetyScore,
            constraintSafetyScore: risk.constraintSafetyScore,
            riskNotes: risk.riskNotes,
            planItems: {
              create: [
                ...result.loaded.map((p) => ({
                  shipmentItemId: p.shipmentItemId,
                  posX: p.posX, posY: p.posY, posZ: p.posZ,
                  rotX: p.rotX, rotY: p.rotY, rotZ: p.rotZ,
                  placedLength: p.placedLength, placedWidth: p.placedWidth, placedHeight: p.placedHeight,
                  isLoaded: true,
                  quantity: p.quantity,
                  loadingOrder: p.loadingOrder,
                })),
                ...result.notLoaded.map((p) => ({
                  shipmentItemId: p.shipmentItemId,
                  posX: 0, posY: 0, posZ: 0,
                  rotX: 0, rotY: 0, rotZ: 0,
                  placedLength: p.placedLength, placedWidth: p.placedWidth, placedHeight: p.placedHeight,
                  isLoaded: false,
                  quantity: p.quantity,
                  loadingOrder: 0,
                })),
              ],
            },
          },
          include: {
            shipment: { include: { container: true } },
            planItems: {
              include: { shipmentItem: { include: { item: true } } },
              orderBy: { loadingOrder: 'asc' },
            },
          },
        });
      }),
    );

    await this.prisma.shipment.update({
      where: { id: shipmentId },
      data: { status: 'OPTIMIZED' },
    });

    await this.audit.log({
      userId,
      action: 'OPTIMIZE_SHIPMENT',
      entityType: 'Shipment',
      entityId: shipmentId,
      metadata: {
        containerCount: planResults.length,
        riskLevel: createdPlans[0]?.riskLevel,
        overallRiskScore: createdPlans[0]?.overallRiskScore,
      },
    });

    // Return all plans with visualization (first plan is backward-compatible primary)
    return createdPlans.map((plan, i) => ({
      ...plan,
      visualization: this.buildVisualization(plan as any, planResults[i].container),
    }));
  }
}
