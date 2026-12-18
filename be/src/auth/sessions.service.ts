import { Inject, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import type { Response } from 'express';
import { APP_CONFIG, type AppConfig } from '../core/config/env.js';
import { PrismaService } from '../core/prisma/prisma.service.js';
import { ACCESS_COOKIE, hashToken, randomToken, REFRESH_COOKIE, TokensService } from '../core/auth/tokens.service.js';
import type { AuthUser } from '../core/auth/auth.decorators.js';

type ClientInfo = { userAgent?: string; ip?: string };

export const SESSION_HINT_COOKIE = 'tm_s';

/**
 * Refresh-token sessions with rotation and reuse detection: every refresh
 * replaces the session; presenting an already-rotated token means it leaked,
 * so the whole family is revoked and the user must sign in again.
 */
@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);

  constructor(
    private readonly db: PrismaService,
    private readonly tokens: TokensService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async start(res: Response, user: AuthUser, client: ClientInfo, familyId?: string): Promise<void> {
    const refresh = randomToken(32);
    await this.db.session.create({
      data: {
        userId: user.id,
        familyId: familyId ?? randomToken(12),
        refreshTokenHash: hashToken(refresh),
        userAgent: client.userAgent?.slice(0, 300),
        ipAddress: client.ip,
        expiresAt: new Date(Date.now() + this.config.REFRESH_TOKEN_TTL_DAYS * 86400_000),
      },
    });
    await this.setCookies(res, user, refresh);
  }

  /** Rotate the refresh token in the cookie; returns the user it belongs to. */
  async rotate(res: Response, presented: string | undefined, client: ClientInfo): Promise<AuthUser> {
    if (!presented) throw new UnauthorizedException('Phiên đăng nhập đã hết hạn');
    const session = await this.db.session.findUnique({
      where: { refreshTokenHash: hashToken(presented) },
      include: { user: { select: { id: true, email: true, role: true, status: true } } },
    });
    if (!session) {
      this.clearCookies(res);
      throw new UnauthorizedException('Phiên đăng nhập đã hết hạn');
    }
    if (session.revokedAt) {
      // A rotated token came back: treat as theft, kill the family.
      await this.db.session.updateMany({ where: { familyId: session.familyId, revokedAt: null }, data: { revokedAt: new Date() } });
      this.logger.warn(`refresh token reuse detected for user ${session.userId}; family revoked`);
      this.clearCookies(res);
      throw new UnauthorizedException('Phiên đăng nhập không còn hợp lệ, vui lòng đăng nhập lại');
    }
    if (session.expiresAt < new Date() || session.user.status !== 'ACTIVE') {
      await this.db.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
      this.clearCookies(res);
      throw new UnauthorizedException('Phiên đăng nhập đã hết hạn');
    }

    const user: AuthUser = { id: session.user.id, email: session.user.email, role: session.user.role };
    const refresh = randomToken(32);
    // Conditional update: only one concurrent refresh can win the rotation.
    const next = await this.db.$transaction(async (tx) => {
      const claimed = await tx.session.updateMany({ where: { id: session.id, revokedAt: null }, data: { revokedAt: new Date() } });
      if (claimed.count === 0) return null;
      const created = await tx.session.create({
        data: {
          userId: user.id,
          familyId: session.familyId,
          refreshTokenHash: hashToken(refresh),
          userAgent: client.userAgent?.slice(0, 300),
          ipAddress: client.ip,
          expiresAt: session.expiresAt, // absolute lifetime of the family
        },
      });
      await tx.session.update({ where: { id: session.id }, data: { replacedById: created.id } });
      return created;
    });
    if (!next) throw new UnauthorizedException('Phiên đăng nhập đang được làm mới, vui lòng thử lại');
    await this.setCookies(res, user, refresh);
    return user;
  }

  async end(res: Response, presented: string | undefined): Promise<void> {
    if (presented) await this.db.session.updateMany({ where: { refreshTokenHash: hashToken(presented), revokedAt: null }, data: { revokedAt: new Date() } });
    this.clearCookies(res);
  }

  async revokeAll(userId: string, exceptRefresh?: string): Promise<void> {
    await this.db.session.updateMany({
      where: { userId, revokedAt: null, ...(exceptRefresh ? { NOT: { refreshTokenHash: hashToken(exceptRefresh) } } : {}) },
      data: { revokedAt: new Date() },
    });
  }

  private async setCookies(res: Response, user: AuthUser, refresh: string) {
    const access = await this.tokens.signAccess(user);
    const base = { httpOnly: true, secure: this.config.isProd, sameSite: 'lax' as const, path: '/' };
    res.cookie(ACCESS_COOKIE, access, { ...base, maxAge: this.tokens.accessTtlSeconds * 1000 });
    res.cookie(REFRESH_COOKIE, refresh, { ...base, maxAge: this.config.REFRESH_TOKEN_TTL_DAYS * 86400_000 });
    // Readable hint only ("a session probably exists"); carries no credential.
    res.cookie(SESSION_HINT_COOKIE, '1', { ...base, httpOnly: false, maxAge: this.config.REFRESH_TOKEN_TTL_DAYS * 86400_000 });
  }

  clearCookies(res: Response) {
    const base = { httpOnly: true, secure: this.config.isProd, sameSite: 'lax' as const, path: '/' };
    res.clearCookie(ACCESS_COOKIE, base);
    res.clearCookie(REFRESH_COOKIE, base);
    res.clearCookie(SESSION_HINT_COOKIE, { ...base, httpOnly: false });
  }
}
