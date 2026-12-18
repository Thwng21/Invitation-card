import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { UserRole } from '../../generated/prisma/enums.js';
import { hasRole, IS_PUBLIC, ROLES, type AuthUser } from './auth.decorators.js';
import { ACCESS_COOKIE, TokensService } from './tokens.service.js';

/**
 * Global guard: every route requires a valid access token unless marked
 * @Public(). Public routes still get `req.user` when a valid token is sent,
 * so they can personalise (e.g. favourites on the catalogue).
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokensService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [ctx.getHandler(), ctx.getClass()]);

    const token = extractToken(req);
    const user = token ? await this.tokens.verifyAccess(token) : null;
    if (user) req.user = user;

    if (isPublic) return true;
    if (!user) throw new UnauthorizedException('Bạn cần đăng nhập');

    const roles = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES, [ctx.getHandler(), ctx.getClass()]);
    if (roles?.length && !hasRole(user, roles)) throw new ForbiddenException('Bạn không có quyền thực hiện thao tác này');
    return true;
  }
}

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  const cookies = (req as Request & { cookies?: Record<string, string> }).cookies;
  return cookies?.[ACCESS_COOKIE] ?? null;
}
