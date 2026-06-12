/**
 * Backend E2E tests — uses mocked PrismaService to test the full HTTP layer
 * (routing, guards, validation, response shape) without a real database.
 *
 * To test against a real DB, set DATABASE_URL_TEST in your environment
 * and replace the mock providers with real ones.
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import * as cookieParser from 'cookie-parser';

import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

// ── Prisma mock ────────────────────────────────────────────────────────────────

let capturedRefreshToken = 'test-refresh-token-placeholder';

const mockPrisma: any = {
  user: {
    findUnique: jest.fn().mockResolvedValue(null),
    create: jest.fn(),
  },
  refreshToken: {
    create: jest.fn().mockResolvedValue({ id: 'rt-1' }),
    findFirst: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  },
  auditLog: { create: jest.fn() },
  container: { findMany: jest.fn().mockResolvedValue([]), create: jest.fn(), findUnique: jest.fn(), update: jest.fn(), delete: jest.fn() },
  item: { findMany: jest.fn().mockResolvedValue([]), create: jest.fn(), findUnique: jest.fn(), update: jest.fn(), delete: jest.fn() },
  shipment: { findMany: jest.fn().mockResolvedValue([]), create: jest.fn(), findUnique: jest.fn(), update: jest.fn(), delete: jest.fn(), count: jest.fn().mockResolvedValue(0) },
  shipmentItem: { findMany: jest.fn().mockResolvedValue([]), create: jest.fn(), upsert: jest.fn(), delete: jest.fn() },
  loadingPlan: { findMany: jest.fn().mockResolvedValue([]), findUnique: jest.fn(), count: jest.fn().mockResolvedValue(0), deleteMany: jest.fn(), create: jest.fn() },
  reportSnapshot: { findMany: jest.fn().mockResolvedValue([]), create: jest.fn(), count: jest.fn().mockResolvedValue(0) },
  sharedReport: { findMany: jest.fn().mockResolvedValue([]), create: jest.fn(), count: jest.fn().mockResolvedValue(0), findUnique: jest.fn() },
  $transaction: jest.fn().mockImplementation(async (fn) => fn(mockPrisma)),
};

// ── App factory ───────────────────────────────────────────────────────────────

async function buildApp(): Promise<INestApplication> {
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(PrismaService)
    .useValue(mockPrisma)
    .compile();

  const app = moduleFixture.createNestApplication();
  app.use(cookieParser());
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.setGlobalPrefix('api/v1');
  await app.init();
  return app;
}

// ── Suite ──────────────────────────────────────────────────────────────────────

describe('Backend E2E (mocked DB)', () => {
  let app: INestApplication;
  let accessToken: string;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    // restore defaults after each test
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.refreshToken.create.mockResolvedValue({ id: 'rt-1' });
    mockPrisma.auditLog.create.mockResolvedValue({});
    mockPrisma.container.findMany.mockResolvedValue([]);
    mockPrisma.loadingPlan.findMany.mockResolvedValue([]);
    mockPrisma.reportSnapshot.findMany.mockResolvedValue([]);
    mockPrisma.sharedReport.findMany.mockResolvedValue([]);
    mockPrisma.loadingPlan.count.mockResolvedValue(0);
    mockPrisma.reportSnapshot.count.mockResolvedValue(0);
    mockPrisma.sharedReport.count.mockResolvedValue(0);
  });

  // ── Auth: Registration ─────────────────────────────────────────────────────

  describe('POST /api/v1/auth/register', () => {
    it('201 on valid payload', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue({
        id: 'u-1', email: 'new@test.com', name: 'New', role: 'USER', isActive: true, createdAt: new Date(),
      });

      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email: 'new@test.com', name: 'New', password: 'Test@1234' });

      expect(res.status).toBe(201);
      expect(res.body.data?.accessToken).toBeDefined();
      accessToken = res.body.data?.accessToken;
    });

    it('409 when email already exists', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'u-1', email: 'exists@test.com' });
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email: 'exists@test.com', name: 'X', password: 'Test@1234' });
      expect(res.status).toBe(409);
    });

    it('400 on weak password (missing special char)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email: 'ok@test.com', name: 'X', password: 'onlyalpha' });
      expect(res.status).toBe(400);
    });
  });

  // ── Auth: Login ────────────────────────────────────────────────────────────

  describe('POST /api/v1/auth/login', () => {
    it('401 on wrong credentials', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'ghost@test.com', password: 'Bad@1234' });
      expect(res.status).toBe(401);
    });

    it('400 on missing fields', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'x@x.com' });
      expect(res.status).toBe(400);
    });
  });

  // ── Auth: Protected routes require token ───────────────────────────────────

  describe('Protected routes', () => {
    it('GET /api/v1/containers → 401 without token', async () => {
      const res = await request(app.getHttpServer()).get('/api/v1/containers');
      expect(res.status).toBe(401);
    });

    it('GET /api/v1/items → 401 without token', async () => {
      const res = await request(app.getHttpServer()).get('/api/v1/items');
      expect(res.status).toBe(401);
    });
  });

  // ── Health ─────────────────────────────────────────────────────────────────

  describe('GET /api/v1/health', () => {
    it('200 — service is alive', async () => {
      const res = await request(app.getHttpServer()).get('/api/v1/health');
      expect(res.status).toBe(200);
    });
  });

  // ── Shared Report: Public access ───────────────────────────────────────────

  describe('GET /api/v1/reports/shared/:token', () => {
    it('404 for unknown token', async () => {
      mockPrisma.sharedReport.findUnique.mockResolvedValue(null);
      const res = await request(app.getHttpServer())
        .get('/api/v1/reports/shared/nonexistent-token');
      expect(res.status).toBe(404);
    });

    it('no auth required (public route)', async () => {
      // Even without accessToken, the endpoint should not return 401
      mockPrisma.sharedReport.findUnique.mockResolvedValue(null);
      const res = await request(app.getHttpServer())
        .get('/api/v1/reports/shared/some-token');
      expect(res.status).not.toBe(401);
    });
  });
});
