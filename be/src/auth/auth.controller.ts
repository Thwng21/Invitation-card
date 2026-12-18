import { Body, Controller, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { CurrentUser, Public, type AuthUser } from '../core/auth/auth.decorators.js';
import { REFRESH_COOKIE } from '../core/auth/tokens.service.js';
import { forgotSchema, loginSchema, registerSchema, resetSchema, tokenSchema, type LoginInput, type RegisterInput } from './auth.schemas.js';
import { AuthService, toSessionUser } from './auth.service.js';
import { SessionsService } from './sessions.service.js';

const client = (req: Request) => ({ userAgent: req.headers['user-agent'], ip: req.ip });
const refreshCookie = (req: Request) => (req as Request & { cookies?: Record<string, string> }).cookies?.[REFRESH_COOKIE];

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionsService,
  ) {}

  @Public()
  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async register(@Body({ schema: registerSchema }) body: RegisterInput, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const user = await this.auth.register(body);
    await this.sessions.start(res, user, client(req));
    return toSessionUser(user);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async login(@Body({ schema: loginSchema }) body: LoginInput, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const user = await this.auth.login(body, req.ip);
    await this.sessions.start(res, user, client(req));
    return toSessionUser(user);
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const user = await this.sessions.rotate(res, refreshCookie(req), client(req));
    return this.auth.me(user.id);
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.sessions.end(res, refreshCookie(req));
  }

  @Post('logout-all')
  @HttpCode(204)
  async logoutAll(@CurrentUser() user: AuthUser, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.sessions.revokeAll(user.id);
    this.sessions.clearCookies(res);
    void req;
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }

  @Public()
  @Post('verify-email')
  @HttpCode(200)
  verifyEmail(@Body({ schema: tokenSchema }) body: { token: string }) {
    return this.auth.verifyEmail(body.token);
  }

  @Post('resend-verification')
  @HttpCode(200)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  resend(@CurrentUser() user: AuthUser) {
    return this.auth.resendVerification(user.id);
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(202)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  forgot(@Body({ schema: forgotSchema }) body: z.infer<typeof forgotSchema>) {
    return this.auth.forgotPassword(body.email);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async reset(@Body({ schema: resetSchema }) body: z.infer<typeof resetSchema>, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.resetPassword(body.token, body.password);
    this.sessions.clearCookies(res);
    return result;
  }
}
