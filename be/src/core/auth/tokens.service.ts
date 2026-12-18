import { Inject, Injectable } from '@nestjs/common';
import { jwtVerify, SignJWT } from 'jose';
import { createHash, randomBytes } from 'node:crypto';
import type { UserRole } from '../../generated/prisma/enums.js';
import { APP_CONFIG, type AppConfig } from '../config/env.js';
import type { AuthUser } from './auth.decorators.js';

export const ACCESS_COOKIE = 'tm_at';
export const REFRESH_COOKIE = 'tm_rt';

@Injectable()
export class TokensService {
  private readonly key: Uint8Array;

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {
    this.key = new TextEncoder().encode(config.JWT_ACCESS_SECRET);
  }

  signAccess(user: AuthUser): Promise<string> {
    return new SignJWT({ role: user.role, email: user.email })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(user.id)
      .setIssuedAt()
      .setIssuer('thiepmoi')
      .setExpirationTime(this.config.JWT_ACCESS_TTL)
      .sign(this.key);
  }

  async verifyAccess(token: string): Promise<AuthUser | null> {
    try {
      const { payload } = await jwtVerify(token, this.key, { issuer: 'thiepmoi', algorithms: ['HS256'] });
      if (!payload.sub) return null;
      return { id: payload.sub, role: payload['role'] as UserRole, email: String(payload['email'] ?? '') };
    } catch {
      return null;
    }
  }

  get accessTtlSeconds(): number {
    return parseDuration(this.config.JWT_ACCESS_TTL);
  }
}

/** Random URL-safe token for refresh sessions, resets, confirmations, guest codes. */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

/** Tokens are stored only as SHA-256 hashes. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function parseDuration(v: string): number {
  const m = /^(\d+)\s*([smhd])?$/.exec(v.trim());
  if (!m) throw new Error(`invalid duration "${v}"`);
  const n = Number(m[1]);
  return n * { s: 1, m: 60, h: 3600, d: 86400 }[(m[2] ?? 's') as 's' | 'm' | 'h' | 'd'];
}
