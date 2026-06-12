import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { generateRecommendations } from './helpers/recommendations.helper';
import { generatePlanPdf } from './helpers/pdf.generator';
import { generatePlanExcel } from './helpers/excel.generator';
import { CreateSnapshotDto } from './dto/create-snapshot.dto';
import { CompareSnapshotsDto } from './dto/compare-snapshots.dto';

const SHARE_TTL_DAYS = 7;

const PLAN_INCLUDE = {
  shipment: {
    include: {
      container: true,
      user: { select: { id: true, name: true, email: true } },
      shipmentItems: {
        include: { item: true },
      },
    },
  },
  planItems: {
    include: {
      shipmentItem: { include: { item: true } },
    },
    orderBy: { loadingOrder: 'asc' as const },
  },
} as const;

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Helpers ────────────────────────────────────────────────────────────────

  private async getPlan(planId: string) {
    const plan = await this.prisma.loadingPlan.findUnique({
      where: { id: planId },
      include: PLAN_INCLUDE,
    });
    if (!plan) throw new NotFoundException(`Loading plan ${planId} not found`);
    return plan;
  }

  private formatPlan(plan: any) {
    return {
      ...plan,
      recommendations: generateRecommendations(plan),
    };
  }

  // ── Dashboard ──────────────────────────────────────────────────────────────

  async getDashboard() {
    const recentPlans = await this.prisma.loadingPlan.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        shipment: {
          include: {
            container: true,
            user: { select: { id: true, name: true } },
          },
        },
      },
    });

    const totalPlans = await this.prisma.loadingPlan.count();

    const highestRisk = recentPlans
      .filter((p) => p.riskLevel === 'DANGEROUS')
      .sort((a, b) => (a.overallRiskScore ?? 100) - (b.overallRiskScore ?? 100))[0] || null;

    const bestUtil = [...recentPlans].sort(
      (a, b) => b.volumeUtilization - a.volumeUtilization,
    )[0] || null;

    const snapshotCount = await this.prisma.reportSnapshot.count();
    const sharedCount = await this.prisma.sharedReport.count({
      where: { revokedAt: null, expiresAt: { gt: new Date() } },
    });

    return {
      recentPlans,
      totalPlans,
      snapshotCount,
      sharedCount,
      highestRisk,
      bestUtilization: bestUtil,
    };
  }

  // ── Single Report ──────────────────────────────────────────────────────────

  async getReport(planId: string) {
    const plan = await this.getPlan(planId);
    const [snapshots, shares] = await Promise.all([
      this.prisma.reportSnapshot.findMany({
        where: { loadingPlanId: planId },
        orderBy: { createdAt: 'desc' },
        include: { createdBy: { select: { id: true, name: true } } },
      }),
      this.prisma.sharedReport.findMany({
        where: { loadingPlanId: planId, revokedAt: null },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return { ...this.formatPlan(plan), snapshots, shares };
  }

  // ── PDF Export ─────────────────────────────────────────────────────────────

  async generatePdf(planId: string) {
    const plan = await this.getPlan(planId);
    const doc = await generatePlanPdf(plan);
    const filename = `report-${plan.shipment?.name?.replace(/\s+/g, '-') || planId}.pdf`;
    return { doc, filename };
  }

  // ── Excel Export ───────────────────────────────────────────────────────────

  async generateExcel(planId: string) {
    const plan = await this.getPlan(planId);
    const buffer = await generatePlanExcel(plan);
    const filename = `report-${plan.shipment?.name?.replace(/\s+/g, '-') || planId}.xlsx`;
    return { buffer, filename };
  }

  // ── Snapshots ──────────────────────────────────────────────────────────────

  async saveSnapshot(planId: string, dto: CreateSnapshotDto, userId: string) {
    const plan = await this.getPlan(planId);

    const snapshotData = {
      planId: plan.id,
      shipmentName: (plan as any).shipment?.name,
      containerName: (plan as any).shipment?.container?.name,
      volumeUtilization: plan.volumeUtilization,
      weightUtilization: plan.weightUtilization,
      totalItems: plan.totalItems,
      loadedItems: plan.loadedItems,
      notLoadedItems: plan.notLoadedItems,
      centerX: plan.centerX,
      centerY: plan.centerY,
      centerZ: plan.centerZ,
      weightLeft: plan.weightLeft,
      weightRight: plan.weightRight,
      weightFront: plan.weightFront,
      weightRear: plan.weightRear,
      riskLevel: plan.riskLevel,
      overallRiskScore: plan.overallRiskScore,
      weightBalanceScore: plan.weightBalanceScore,
      centerOfGravityScore: plan.centerOfGravityScore,
      stackSafetyScore: plan.stackSafetyScore,
      constraintSafetyScore: plan.constraintSafetyScore,
      snapshotAt: new Date().toISOString(),
    };

    return this.prisma.reportSnapshot.create({
      data: {
        loadingPlanId: planId,
        snapshotName: dto.snapshotName,
        snapshotData,
        createdById: userId,
      },
      include: { createdBy: { select: { id: true, name: true } } },
    });
  }

  async listSnapshots(planId: string) {
    return this.prisma.reportSnapshot.findMany({
      where: { loadingPlanId: planId },
      orderBy: { createdAt: 'desc' },
      include: { createdBy: { select: { id: true, name: true } } },
    });
  }

  async deleteSnapshot(snapId: string, userId: string, userRole: string) {
    const snap = await this.prisma.reportSnapshot.findUnique({ where: { id: snapId } });
    if (!snap) throw new NotFoundException('Snapshot not found');
    if (userRole !== 'ADMIN' && snap.createdById !== userId) {
      throw new ForbiddenException('Not allowed to delete this snapshot');
    }
    await this.prisma.reportSnapshot.delete({ where: { id: snapId } });
    return { message: 'Snapshot deleted' };
  }

  // ── Compare Snapshots ──────────────────────────────────────────────────────

  async compareSnapshots(dto: CompareSnapshotsDto) {
    const [snapA, snapB] = await Promise.all([
      this.prisma.reportSnapshot.findUnique({
        where: { id: dto.snapshotAId },
        include: { createdBy: { select: { id: true, name: true } } },
      }),
      this.prisma.reportSnapshot.findUnique({
        where: { id: dto.snapshotBId },
        include: { createdBy: { select: { id: true, name: true } } },
      }),
    ]);

    if (!snapA) throw new NotFoundException(`Snapshot A not found`);
    if (!snapB) throw new NotFoundException(`Snapshot B not found`);

    const a = snapA.snapshotData as Record<string, any>;
    const b = snapB.snapshotData as Record<string, any>;

    const diffField = (key: string) => ({
      a: a[key] ?? null,
      b: b[key] ?? null,
      delta: a[key] != null && b[key] != null ? +(b[key] - a[key]).toFixed(2) : null,
    });

    return {
      snapshotA: snapA,
      snapshotB: snapB,
      diff: {
        volumeUtilization: diffField('volumeUtilization'),
        weightUtilization: diffField('weightUtilization'),
        loadedItems: diffField('loadedItems'),
        notLoadedItems: diffField('notLoadedItems'),
        overallRiskScore: diffField('overallRiskScore'),
        weightBalanceScore: diffField('weightBalanceScore'),
        centerOfGravityScore: diffField('centerOfGravityScore'),
        stackSafetyScore: diffField('stackSafetyScore'),
        constraintSafetyScore: diffField('constraintSafetyScore'),
        centerX: diffField('centerX'),
        centerY: diffField('centerY'),
        centerZ: diffField('centerZ'),
      },
    };
  }

  // ── Share Links ────────────────────────────────────────────────────────────

  async createShareLink(planId: string, userId: string) {
    // verify plan exists
    await this.getPlan(planId);

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + SHARE_TTL_DAYS * 24 * 60 * 60 * 1000);

    return this.prisma.sharedReport.create({
      data: { token, loadingPlanId: planId, expiresAt, createdById: userId },
    });
  }

  async listShareLinks(planId: string) {
    return this.prisma.sharedReport.findMany({
      where: { loadingPlanId: planId },
      orderBy: { createdAt: 'desc' },
      include: { createdBy: { select: { id: true, name: true } } },
    });
  }

  async revokeShareLink(shareId: string, userId: string, userRole: string) {
    const share = await this.prisma.sharedReport.findUnique({ where: { id: shareId } });
    if (!share) throw new NotFoundException('Share link not found');
    if (userRole !== 'ADMIN' && share.createdById !== userId) {
      throw new ForbiddenException('Not allowed to revoke this share link');
    }
    return this.prisma.sharedReport.update({
      where: { id: shareId },
      data: { revokedAt: new Date() },
    });
  }

  // ── Public Shared Report ───────────────────────────────────────────────────

  async getByShareToken(token: string) {
    const share = await this.prisma.sharedReport.findUnique({ where: { token } });
    if (!share) throw new NotFoundException('Share link not found');
    if (share.revokedAt) throw new ForbiddenException('Share link has been revoked');
    if (share.expiresAt < new Date()) throw new ForbiddenException('Share link has expired');

    const plan = await this.getPlan(share.loadingPlanId);
    return {
      share: { id: share.id, expiresAt: share.expiresAt },
      plan: this.formatPlan(plan),
    };
  }

  async generateSharedPdf(token: string) {
    const share = await this.prisma.sharedReport.findUnique({ where: { token } });
    if (!share) throw new NotFoundException('Share link not found');
    if (share.revokedAt) throw new ForbiddenException('Share link has been revoked');
    if (share.expiresAt < new Date()) throw new ForbiddenException('Share link has expired');

    return this.generatePdf(share.loadingPlanId);
  }
}
