import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { randomBytes, createHash } from 'crypto';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

const SALT_ROUNDS = 12;
const ACCESS_EXPIRES = '15m';
const ACCESS_EXPIRES_MS = 15 * 60 * 1000;
const REFRESH_EXPIRES_MS = 7 * 24 * 60 * 60 * 1000;

const MAX_FAILED = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;

interface FailRecord { count: number; firstAt: number }

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function safeUser(user: { id: string; email: string; name: string; role: any; isActive: boolean; createdAt: Date }) {
  const { id, email, name, role, isActive, createdAt } = user;
  return { id, email, name, role, isActive, createdAt };
}

@Injectable()
export class AuthService {
  private readonly failedAttempts = new Map<string, FailRecord>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  // ── Brute force helpers ─────────────────────────────────────────────────────

  checkBruteForce(email: string): void {
    const key = email.toLowerCase();
    const record = this.failedAttempts.get(key);
    if (!record) return;

    if (Date.now() - record.firstAt > LOCKOUT_WINDOW_MS) {
      this.failedAttempts.delete(key);
      return;
    }

    if (record.count >= MAX_FAILED) {
      throw new HttpException(
        'Account temporarily locked. Try again in 15 minutes.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  recordFailedAttempt(email: string): void {
    const key = email.toLowerCase();
    const record = this.failedAttempts.get(key);
    if (!record || Date.now() - record.firstAt > LOCKOUT_WINDOW_MS) {
      this.failedAttempts.set(key, { count: 1, firstAt: Date.now() });
    } else {
      record.count++;
    }
  }

  clearFailedAttempts(email: string): void {
    this.failedAttempts.delete(email.toLowerCase());
  }

  isAccountLocked(email: string): boolean {
    const key = email.toLowerCase();
    const record = this.failedAttempts.get(key);
    if (!record) return false;
    if (Date.now() - record.firstAt > LOCKOUT_WINDOW_MS) {
      this.failedAttempts.delete(key);
      return false;
    }
    return record.count >= MAX_FAILED;
  }

  // ── Register ────────────────────────────────────────────────────────────────

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already in use');

    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const user = await this.prisma.user.create({
      data: { email: dto.email, name: dto.name, passwordHash },
    });

    const tokens = await this.generateTokens(user);
    return { user: safeUser(user), ...tokens };
  }

  // ── Login ───────────────────────────────────────────────────────────────────

  async login(dto: LoginDto) {
    this.checkBruteForce(dto.email);

    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !user.isActive) {
      this.recordFailedAttempt(dto.email);
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatch) {
      this.recordFailedAttempt(dto.email);
      throw new UnauthorizedException('Invalid credentials');
    }

    this.clearFailedAttempts(dto.email);
    const tokens = await this.generateTokens(user);
    return { user: safeUser(user), ...tokens };
  }

  // ── Refresh ─────────────────────────────────────────────────────────────────

  async refresh(rawRefreshToken: string) {
    const tokenHash = hashToken(rawRefreshToken);
    const stored = await this.prisma.refreshToken.findFirst({
      where: { tokenHash, revokedAt: null, expiresAt: { gt: new Date() } },
      include: {
        user: { select: { id: true, email: true, name: true, role: true, isActive: true, createdAt: true } },
      },
    });

    if (!stored || !stored.user.isActive) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    const tokens = await this.generateTokens(stored.user);
    return { user: safeUser(stored.user), ...tokens };
  }

  // ── Logout ──────────────────────────────────────────────────────────────────

  async logout(rawRefreshToken: string) {
    if (!rawRefreshToken) return;
    const tokenHash = hashToken(rawRefreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  // ── Logout All ──────────────────────────────────────────────────────────────

  async logoutAll(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  // ── Me ──────────────────────────────────────────────────────────────────────

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, role: true, isActive: true, createdAt: true },
    });
    if (!user) throw new UnauthorizedException('User not found');
    return user;
  }

  // ── Token helpers ────────────────────────────────────────────────────────────

  private async generateTokens(user: { id: string; email: string; name: string; role: any }) {
    const payload = { sub: user.id, email: user.email, role: user.role, name: user.name };

    const accessToken = this.jwt.sign(payload, {
      secret: this.config.get<string>('JWT_ACCESS_SECRET') || 'change-me-access',
      expiresIn: ACCESS_EXPIRES,
    });

    const rawRefreshToken = randomBytes(40).toString('hex');
    const tokenHash = hashToken(rawRefreshToken);
    const expiresAt = new Date(Date.now() + REFRESH_EXPIRES_MS);

    await this.prisma.refreshToken.create({
      data: { userId: user.id, tokenHash, expiresAt },
    });

    return { accessToken, rawRefreshToken, accessTokenExpiresIn: ACCESS_EXPIRES_MS };
  }
}
