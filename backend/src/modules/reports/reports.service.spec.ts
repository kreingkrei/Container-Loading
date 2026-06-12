import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { PrismaService } from '../../prisma/prisma.service';

// ── Prisma mock ────────────────────────────────────────────────────────────────

const mockPrisma = {
  loadingPlan: { findUnique: jest.fn(), findMany: jest.fn(), count: jest.fn() },
  reportSnapshot: {
    create: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), delete: jest.fn(), count: jest.fn(),
  },
  sharedReport: {
    create: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), update: jest.fn(), count: jest.fn(),
  },
};

// ── Fixtures ───────────────────────────────────────────────────────────────────

function makePlan(overrides: Record<string, any> = {}) {
  return {
    id: 'plan-1',
    shipmentId: 'ship-1',
    containerIndex: 0,
    volumeUtilization: 78.5,
    weightUtilization: 65.0,
    totalItems: 10,
    loadedItems: 9,
    notLoadedItems: 1,
    centerX: 150, centerY: 100, centerZ: 120,
    weightLeft: 500, weightRight: 480, weightFront: 300, weightRear: 680,
    riskLevel: 'SAFE',
    overallRiskScore: 85,
    weightBalanceScore: 90,
    centerOfGravityScore: 88,
    stackSafetyScore: 95,
    constraintSafetyScore: 80,
    riskNotes: ['All good'],
    createdAt: new Date(),
    shipment: {
      name: 'Test Shipment',
      status: 'OPTIMIZED',
      container: { id: 'c-1', name: '20ft Container', length: 590, width: 235, height: 239, maxWeight: 28000 },
      user: { id: 'u-1', name: 'Admin', email: 'admin@test.com' },
      shipmentItems: [],
    },
    planItems: [
      {
        id: 'pi-1', shipmentItemId: 'si-1', posX: 0, posY: 0, posZ: 0,
        placedLength: 100, placedWidth: 100, placedHeight: 100,
        isLoaded: true, loadingOrder: 1, quantity: 1,
        shipmentItem: { item: { name: 'Box A', weight: 50, color: '#ff0000', fragile: false, canRotate: true, canStack: true } },
      },
    ],
    ...overrides,
  };
}

const SNAP_ID = 'snap-1';
const SHARE_ID = 'share-1';
const USER_ID = 'user-1';
const ADMIN_ID = 'admin-1';

function makeSnapshot(overrides: Record<string, any> = {}) {
  return {
    id: SNAP_ID, loadingPlanId: 'plan-1', snapshotName: 'v1', snapshotData: {
      planId: 'plan-1', volumeUtilization: 78.5, overallRiskScore: 85, loadedItems: 9, totalItems: 10,
    },
    createdById: USER_ID, createdAt: new Date(),
    createdBy: { id: USER_ID, name: 'User' },
    ...overrides,
  };
}

function makeShare(overrides: Record<string, any> = {}) {
  return {
    id: SHARE_ID, token: 'abc123token', loadingPlanId: 'plan-1',
    expiresAt: new Date(Date.now() + 86400000 * 7),
    revokedAt: null, createdById: USER_ID, createdAt: new Date(),
    ...overrides,
  };
}

// ── Suite ──────────────────────────────────────────────────────────────────────

describe('ReportsService', () => {
  let service: ReportsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get<ReportsService>(ReportsService);
  });

  // ── getDashboard ───────────────────────────────────────────────────────────

  describe('getDashboard', () => {
    it('returns recent plans and counts', async () => {
      mockPrisma.loadingPlan.findMany.mockResolvedValue([makePlan()]);
      mockPrisma.loadingPlan.count.mockResolvedValue(1);
      mockPrisma.reportSnapshot.count.mockResolvedValue(2);
      mockPrisma.sharedReport.count.mockResolvedValue(1);

      const result = await service.getDashboard();

      expect(result.recentPlans).toHaveLength(1);
      expect(result.totalPlans).toBe(1);
      expect(result.snapshotCount).toBe(2);
    });
  });

  // ── getReport ──────────────────────────────────────────────────────────────

  describe('getReport', () => {
    it('returns plan with recommendations', async () => {
      mockPrisma.loadingPlan.findUnique.mockResolvedValue(makePlan());
      mockPrisma.reportSnapshot.findMany.mockResolvedValue([]);
      mockPrisma.sharedReport.findMany.mockResolvedValue([]);

      const result = await service.getReport('plan-1');

      expect(result.id).toBe('plan-1');
      expect(result.recommendations).toBeInstanceOf(Array);
      expect(result.recommendations.length).toBeGreaterThan(0);
    });

    it('throws NotFoundException for non-existent plan', async () => {
      mockPrisma.loadingPlan.findUnique.mockResolvedValue(null);
      await expect(service.getReport('ghost-plan')).rejects.toThrow(NotFoundException);
    });
  });

  // ── generatePdf ────────────────────────────────────────────────────────────

  describe('generatePdf', () => {
    it('returns a pdf document stream and filename', async () => {
      mockPrisma.loadingPlan.findUnique.mockResolvedValue(makePlan());
      const { doc, filename } = await service.generatePdf('plan-1');
      expect(filename).toMatch(/\.pdf$/);
      expect(typeof doc.pipe).toBe('function');
    });
  });

  // ── generateExcel ──────────────────────────────────────────────────────────

  describe('generateExcel', () => {
    it('returns excel buffer and filename with .xlsx extension', async () => {
      mockPrisma.loadingPlan.findUnique.mockResolvedValue(makePlan());
      const { buffer, filename } = await service.generateExcel('plan-1');
      expect(filename).toMatch(/\.xlsx$/);
      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(0);
    });
  });

  // ── saveSnapshot ───────────────────────────────────────────────────────────

  describe('saveSnapshot', () => {
    it('creates and returns a snapshot', async () => {
      mockPrisma.loadingPlan.findUnique.mockResolvedValue(makePlan());
      mockPrisma.reportSnapshot.create.mockResolvedValue(makeSnapshot());

      const result = await service.saveSnapshot('plan-1', { snapshotName: 'v1' }, USER_ID);

      expect(result.snapshotName).toBe('v1');
      expect(mockPrisma.reportSnapshot.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ snapshotName: 'v1', loadingPlanId: 'plan-1', createdById: USER_ID }),
        }),
      );
    });

    it('throws NotFoundException for missing plan', async () => {
      mockPrisma.loadingPlan.findUnique.mockResolvedValue(null);
      await expect(service.saveSnapshot('bad-plan', { snapshotName: 'v1' }, USER_ID))
        .rejects.toThrow(NotFoundException);
    });
  });

  // ── listSnapshots ──────────────────────────────────────────────────────────

  describe('listSnapshots', () => {
    it('returns snapshots ordered by createdAt desc', async () => {
      const snapshots = [makeSnapshot(), makeSnapshot({ id: 'snap-2', snapshotName: 'v2' })];
      mockPrisma.reportSnapshot.findMany.mockResolvedValue(snapshots);

      const result = await service.listSnapshots('plan-1');
      expect(result).toHaveLength(2);
    });
  });

  // ── deleteSnapshot ─────────────────────────────────────────────────────────

  describe('deleteSnapshot', () => {
    it('deletes snapshot when user is the creator', async () => {
      mockPrisma.reportSnapshot.findUnique.mockResolvedValue(makeSnapshot({ createdById: USER_ID }));
      mockPrisma.reportSnapshot.delete.mockResolvedValue({});

      await expect(service.deleteSnapshot(SNAP_ID, USER_ID, 'USER')).resolves.not.toThrow();
      expect(mockPrisma.reportSnapshot.delete).toHaveBeenCalledWith({ where: { id: SNAP_ID } });
    });

    it('allows ADMIN to delete any snapshot', async () => {
      mockPrisma.reportSnapshot.findUnique.mockResolvedValue(makeSnapshot({ createdById: 'another-user' }));
      mockPrisma.reportSnapshot.delete.mockResolvedValue({});

      await expect(service.deleteSnapshot(SNAP_ID, ADMIN_ID, 'ADMIN')).resolves.not.toThrow();
    });

    it('throws ForbiddenException when non-admin user tries to delete another\'s snapshot', async () => {
      mockPrisma.reportSnapshot.findUnique.mockResolvedValue(makeSnapshot({ createdById: 'other-user' }));

      await expect(service.deleteSnapshot(SNAP_ID, USER_ID, 'USER'))
        .rejects.toThrow(ForbiddenException);
    });

    it('throws NotFoundException for non-existent snapshot', async () => {
      mockPrisma.reportSnapshot.findUnique.mockResolvedValue(null);
      await expect(service.deleteSnapshot('ghost', USER_ID, 'USER')).rejects.toThrow(NotFoundException);
    });
  });

  // ── compareSnapshots ───────────────────────────────────────────────────────

  describe('compareSnapshots', () => {
    it('returns diff between two snapshots', async () => {
      const snapA = makeSnapshot({ id: 'snap-A', snapshotData: { volumeUtilization: 70, overallRiskScore: 80 } });
      const snapB = makeSnapshot({ id: 'snap-B', snapshotData: { volumeUtilization: 85, overallRiskScore: 75 } });

      mockPrisma.reportSnapshot.findUnique
        .mockResolvedValueOnce(snapA)
        .mockResolvedValueOnce(snapB);

      const result = await service.compareSnapshots({ snapshotAId: 'snap-A', snapshotBId: 'snap-B' });

      expect(result.snapshotA.id).toBe('snap-A');
      expect(result.snapshotB.id).toBe('snap-B');
      expect(result.diff.volumeUtilization.delta).toBeCloseTo(15, 0);
      expect(result.diff.overallRiskScore.delta).toBeCloseTo(-5, 0);
    });

    it('throws NotFoundException for missing snapshot', async () => {
      mockPrisma.reportSnapshot.findUnique.mockResolvedValue(null);
      await expect(service.compareSnapshots({ snapshotAId: 'bad', snapshotBId: 'snap-B' }))
        .rejects.toThrow(NotFoundException);
    });
  });

  // ── createShareLink ────────────────────────────────────────────────────────

  describe('createShareLink', () => {
    it('creates share link with a unique token', async () => {
      mockPrisma.loadingPlan.findUnique.mockResolvedValue(makePlan());
      mockPrisma.sharedReport.create.mockResolvedValue(makeShare());

      const result = await service.createShareLink('plan-1', USER_ID);

      expect(result.token).toBeDefined();
      expect(mockPrisma.sharedReport.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ loadingPlanId: 'plan-1', createdById: USER_ID }),
        }),
      );
    });
  });

  // ── revokeShareLink ────────────────────────────────────────────────────────

  describe('revokeShareLink', () => {
    it('sets revokedAt on the share', async () => {
      mockPrisma.sharedReport.findUnique.mockResolvedValue(makeShare({ createdById: USER_ID }));
      mockPrisma.sharedReport.update.mockResolvedValue({});

      await expect(service.revokeShareLink(SHARE_ID, USER_ID, 'USER')).resolves.not.toThrow();
      expect(mockPrisma.sharedReport.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { revokedAt: expect.any(Date) } }),
      );
    });

    it('throws ForbiddenException when non-owner tries to revoke', async () => {
      mockPrisma.sharedReport.findUnique.mockResolvedValue(makeShare({ createdById: 'owner-user' }));
      await expect(service.revokeShareLink(SHARE_ID, 'other-user', 'USER'))
        .rejects.toThrow(ForbiddenException);
    });
  });

  // ── getByShareToken ────────────────────────────────────────────────────────

  describe('getByShareToken', () => {
    it('returns plan data for a valid token', async () => {
      mockPrisma.sharedReport.findUnique.mockResolvedValue(makeShare());
      mockPrisma.loadingPlan.findUnique.mockResolvedValue(makePlan());

      const result = await service.getByShareToken('abc123token');
      expect(result.plan.id).toBe('plan-1');
      expect(result.share.expiresAt).toBeDefined();
    });

    it('throws NotFoundException for unknown token', async () => {
      mockPrisma.sharedReport.findUnique.mockResolvedValue(null);
      await expect(service.getByShareToken('unknown')).rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException for revoked token', async () => {
      mockPrisma.sharedReport.findUnique.mockResolvedValue(makeShare({ revokedAt: new Date() }));
      await expect(service.getByShareToken('abc123token')).rejects.toThrow(ForbiddenException);
    });

    it('throws ForbiddenException for expired token', async () => {
      mockPrisma.sharedReport.findUnique.mockResolvedValue(
        makeShare({ expiresAt: new Date(Date.now() - 86400000) })
      );
      await expect(service.getByShareToken('abc123token')).rejects.toThrow(ForbiddenException);
    });
  });
});
