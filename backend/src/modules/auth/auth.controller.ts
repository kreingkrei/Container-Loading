import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import { AuditService } from '../audit/audit.service';

const isProd = process.env.NODE_ENV === 'production';
const REFRESH_COOKIE = 'refresh_token';
const REFRESH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

// Cross-domain cookie config (Vercel frontend → Render backend):
// sameSite:'none' + secure:true is required for cookies to be sent across different origins.
// In development: sameSite:'lax' + secure:false works with localhost.
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProd,
  sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
  path: '/',
};

function setCookieRefreshToken(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE, token, { ...COOKIE_OPTIONS, maxAge: REFRESH_MAX_AGE_MS });
}

function clearCookieRefreshToken(res: Response) {
  // Options must match the original set() call for the browser to clear the cookie
  res.clearCookie(REFRESH_COOKIE, COOKIE_OPTIONS);
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly auditService: AuditService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('register')
  async register(
    @Body() dto: RegisterDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.register(dto);
    setCookieRefreshToken(res, result.rawRefreshToken);
    await this.auditService.log({
      userId: result.user.id,
      action: 'REGISTER',
      entityType: 'User',
      entityId: result.user.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return {
      user: result.user,
      accessToken: result.accessToken,
      accessTokenExpiresIn: result.accessTokenExpiresIn,
    };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    try {
      const result = await this.authService.login(dto);
      setCookieRefreshToken(res, result.rawRefreshToken);
      await this.auditService.log({
        userId: result.user.id,
        action: 'LOGIN_SUCCESS',
        entityType: 'User',
        entityId: result.user.id,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      });
      return {
        user: result.user,
        accessToken: result.accessToken,
        accessTokenExpiresIn: result.accessTokenExpiresIn,
      };
    } catch (err) {
      // 429 = already locked before this attempt; otherwise check if it just locked
      const blocked = err?.status === 429;
      const isNowLocked = !blocked && this.authService.isAccountLocked(dto.email);
      await this.auditService.log({
        action: blocked ? 'LOGIN_BLOCKED' : isNowLocked ? 'ACCOUNT_LOCKED' : 'LOGIN_FAILED',
        metadata: { email: dto.email },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      });
      throw err;
    }
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const rawToken: string | undefined = (req as any).cookies?.[REFRESH_COOKIE];
    if (!rawToken) {
      clearCookieRefreshToken(res);
      throw new UnauthorizedException('No refresh token');
    }
    const result = await this.authService.refresh(rawToken);
    setCookieRefreshToken(res, result.rawRefreshToken);
    return {
      user: result.user,
      accessToken: result.accessToken,
      accessTokenExpiresIn: result.accessTokenExpiresIn,
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @CurrentUser() user: any,
  ) {
    const rawToken: string | undefined = (req as any).cookies?.[REFRESH_COOKIE];
    await this.authService.logout(rawToken ?? '');
    clearCookieRefreshToken(res);
    await this.auditService.log({
      userId: user?.id,
      action: 'LOGOUT',
      entityType: 'User',
      entityId: user?.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return { message: 'Logged out successfully' };
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  async logoutAll(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @CurrentUser() user: any,
  ) {
    await this.authService.logoutAll(user.id);
    clearCookieRefreshToken(res);
    await this.auditService.log({
      userId: user.id,
      action: 'LOGOUT_ALL',
      entityType: 'User',
      entityId: user.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return { message: 'All sessions revoked' };
  }

  @Get('me')
  me(@CurrentUser() user: any) {
    return this.authService.me(user.id);
  }
}
