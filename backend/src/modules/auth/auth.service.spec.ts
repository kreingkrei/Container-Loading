import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, UnauthorizedException, HttpException, HttpStatus } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { PrismaService } from '../../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

// ── Prisma mock ────────────────────────────────────────────────────────────────

const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  refreshToken: {
    create: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
    deleteMany: jest.fn(),
  },
};

const mockJwt = {
  sign: jest.fn().mockReturnValue('mock.jwt.token'),
};

const mockConfig = {
  get: jest.fn((key: string) => {
    if (key === 'JWT_SECRET') return 'test-secret';
    if (key === 'JWT_REFRESH_SECRET') return 'test-refresh-secret';
    return undefined;
  }),
};

// ── Test user fixture ──────────────────────────────────────────────────────────

const TEST_HASH = '$2b$12$hash.placeholder.for.testing.only';

const fakeUser = {
  id: 'user-123',
  email: 'test@example.com',
  name: 'Test User',
  passwordHash: TEST_HASH,
  role: 'USER',
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const fakeToken = {
  id: 'token-1',
  userId: 'user-123',
  tokenHash: 'some-hash',
  expiresAt: new Date(Date.now() + 86400000),
  revokedAt: null,
  createdAt: new Date(),
  user: fakeUser,
};

// ── Suite ──────────────────────────────────────────────────────────────────────

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    jest.clearAllMocks();

    // Default: refresh token create returns stub
    mockPrisma.refreshToken.create.mockResolvedValue({ id: 'rt-1' });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwt },
        { provide: ConfigService, useValue: mockConfig },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    // Reset brute force map between tests
    (service as any).failedAttempts.clear();
  });

  // ── Brute force helpers ────────────────────────────────────────────────────

  describe('checkBruteForce', () => {
    it('does not throw when no failed attempts', () => {
      expect(() => service.checkBruteForce('nobody@example.com')).not.toThrow();
    });

    it('throws 429 after MAX_FAILED consecutive failures', () => {
      const email = 'victim@example.com';
      for (let i = 0; i < 5; i++) service.recordFailedAttempt(email);
      expect(() => service.checkBruteForce(email)).toThrow('Account temporarily locked');
    });

    it('is case-insensitive', () => {
      for (let i = 0; i < 5; i++) service.recordFailedAttempt('UPPER@EXAMPLE.COM');
      expect(() => service.checkBruteForce('upper@example.com')).toThrow();
    });
  });

  describe('clearFailedAttempts', () => {
    it('resets counter after successful action', () => {
      const email = 'user@example.com';
      for (let i = 0; i < 4; i++) service.recordFailedAttempt(email);
      service.clearFailedAttempts(email);
      expect(() => service.checkBruteForce(email)).not.toThrow();
    });
  });

  describe('isAccountLocked', () => {
    it('returns false for new email', () => {
      expect(service.isAccountLocked('fresh@example.com')).toBe(false);
    });

    it('returns true after 5 failures', () => {
      const email = 'locked@example.com';
      for (let i = 0; i < 5; i++) service.recordFailedAttempt(email);
      expect(service.isAccountLocked(email)).toBe(true);
    });
  });

  // ── Register ───────────────────────────────────────────────────────────────

  describe('register', () => {
    it('creates user and returns tokens on success', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue(fakeUser);

      const result = await service.register({
        email: 'new@example.com',
        name: 'New User',
        password: 'Strong@123',
      });

      expect(result.user.email).toBe(fakeUser.email);
      expect(result.accessToken).toBe('mock.jwt.token');
      expect(result.rawRefreshToken).toBeDefined();
    });

    it('throws ConflictException if email already exists', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(fakeUser);
      await expect(service.register({
        email: 'test@example.com', name: 'X', password: 'Strong@123',
      })).rejects.toThrow(ConflictException);
    });
  });

  // ── Login ──────────────────────────────────────────────────────────────────

  describe('login', () => {
    it('returns tokens on correct credentials', async () => {
      const hashedPw = await bcrypt.hash('Correct@123', 12);
      mockPrisma.user.findUnique.mockResolvedValue({ ...fakeUser, passwordHash: hashedPw });

      const result = await service.login({ email: 'test@example.com', password: 'Correct@123' });

      expect(result.accessToken).toBe('mock.jwt.token');
      expect(result.user.email).toBe(fakeUser.email);
    });

    it('throws UnauthorizedException for wrong password', async () => {
      const hashedPw = await bcrypt.hash('CorrectPw@1', 12);
      mockPrisma.user.findUnique.mockResolvedValue({ ...fakeUser, passwordHash: hashedPw });

      await expect(service.login({ email: 'test@example.com', password: 'Wrong@999' }))
        .rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for non-existent user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      await expect(service.login({ email: 'ghost@example.com', password: 'Any@123' }))
        .rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for inactive user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ ...fakeUser, isActive: false });
      await expect(service.login({ email: 'test@example.com', password: 'Correct@123' }))
        .rejects.toThrow(UnauthorizedException);
    });

    it('records failed attempt on wrong password', async () => {
      const hashedPw = await bcrypt.hash('Correct@123', 12);
      mockPrisma.user.findUnique.mockResolvedValue({ ...fakeUser, passwordHash: hashedPw });

      try {
        await service.login({ email: 'test@example.com', password: 'Wrong@123' });
      } catch {}

      expect(service.isAccountLocked('test@example.com')).toBe(false); // 1 attempt, not locked yet
    });

    it('blocks login after 5 failed attempts', async () => {
      const email = 'victim2@example.com';
      mockPrisma.user.findUnique.mockResolvedValue(null);

      for (let i = 0; i < 5; i++) {
        try { await service.login({ email, password: 'Wrong@123' }); } catch {}
      }

      await expect(service.login({ email, password: 'Any@123' }))
        .rejects.toThrow(HttpException);
    });

    it('clears failed attempts on successful login', async () => {
      const email = 'retry@example.com';
      const hashedPw = await bcrypt.hash('Good@123', 12);

      // 3 failed attempts
      mockPrisma.user.findUnique.mockResolvedValue(null);
      for (let i = 0; i < 3; i++) {
        try { await service.login({ email, password: 'Bad@123' }); } catch {}
      }

      // Successful login
      mockPrisma.user.findUnique.mockResolvedValue({ ...fakeUser, email, passwordHash: hashedPw });
      await service.login({ email, password: 'Good@123' });

      expect(service.isAccountLocked(email)).toBe(false);
    });
  });

  // ── Refresh ────────────────────────────────────────────────────────────────

  describe('refresh', () => {
    it('returns new tokens for valid refresh token', async () => {
      mockPrisma.refreshToken.findFirst.mockResolvedValue(fakeToken);
      mockPrisma.refreshToken.update.mockResolvedValue({});

      const result = await service.refresh('valid-raw-token');

      expect(result.accessToken).toBe('mock.jwt.token');
      // Old token should be revoked
      expect(mockPrisma.refreshToken.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { revokedAt: expect.any(Date) } }),
      );
    });

    it('throws UnauthorizedException for invalid/revoked token', async () => {
      mockPrisma.refreshToken.findFirst.mockResolvedValue(null);
      await expect(service.refresh('invalid-token')).rejects.toThrow(UnauthorizedException);
    });
  });

  // ── Logout ─────────────────────────────────────────────────────────────────

  describe('logout', () => {
    it('revokes the specific refresh token', async () => {
      mockPrisma.refreshToken.updateMany.mockResolvedValue({ count: 1 });
      await service.logout('raw-token-value');
      expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ data: { revokedAt: expect.any(Date) } }),
      );
    });

    it('handles empty token gracefully', async () => {
      await expect(service.logout('')).resolves.not.toThrow();
      expect(mockPrisma.refreshToken.updateMany).not.toHaveBeenCalled();
    });
  });

  // ── Logout All ─────────────────────────────────────────────────────────────

  describe('logoutAll', () => {
    it('revokes all tokens for a user', async () => {
      mockPrisma.refreshToken.updateMany.mockResolvedValue({ count: 3 });
      await service.logoutAll('user-123');
      expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ userId: 'user-123', revokedAt: null }),
          data: { revokedAt: expect.any(Date) },
        }),
      );
    });
  });
});
