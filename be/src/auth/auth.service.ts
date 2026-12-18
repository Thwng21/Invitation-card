import { BadRequestException, ConflictException, Inject, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../core/config/env.js';
import { PrismaService, isUniqueViolation } from '../core/prisma/prisma.service.js';
import { emailLayout, escapeHtml, Mailer } from '../core/mail/mailer.js';
import { hashToken, randomToken } from '../core/auth/tokens.service.js';
import type { AuthUser } from '../core/auth/auth.decorators.js';
import type { AuthTokenPurpose } from '../generated/prisma/enums.js';
import { DUMMY_HASH, hashPassword, verifyPassword } from './password.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';

export const userSelect = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  role: true,
  locale: true,
  emailVerifiedAt: true,
  createdAt: true,
  avatar: { select: { url: true } },
} as const;

type UserRow = {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: AuthUser['role'];
  locale: string;
  emailVerifiedAt: Date | null;
  createdAt: Date;
  avatar: { url: string } | null;
};

export function toSessionUser(u: UserRow) {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    phone: u.phone,
    role: u.role,
    locale: u.locale,
    emailVerified: Boolean(u.emailVerifiedAt),
    avatarUrl: u.avatar?.url ?? null,
    createdAt: u.createdAt,
  };
}

const TOKEN_TTL: Record<AuthTokenPurpose, number> = {
  EMAIL_VERIFICATION: 48 * 3600_000,
  PASSWORD_RESET: 3600_000,
  EMAIL_CHANGE: 24 * 3600_000,
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly db: PrismaService,
    private readonly mailer: Mailer,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async register(input: RegisterInput) {
    const passwordHash = await hashPassword(input.password);
    try {
      const user = await this.db.user.create({
        data: { email: input.email, fullName: input.fullName, phone: input.phone, passwordHash },
        select: userSelect,
      });
      await this.sendVerification(user.id, user.email, user.fullName);
      await this.audit(user.id, 'auth.register');
      return user;
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException('Email này đã được đăng ký. Bạn có thể đăng nhập hoặc đặt lại mật khẩu.');
      throw e;
    }
  }

  /** Same work and same error whether the email exists or not. */
  async login(input: LoginInput, ip?: string) {
    const user = await this.db.user.findUnique({ where: { email: input.email }, select: { ...userSelect, passwordHash: true, status: true } });
    const ok = await verifyPassword(input.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok || !user.passwordHash) {
      await this.audit(user?.id ?? null, 'auth.login_failed', { email: input.email }, ip);
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    }
    if (user.status !== 'ACTIVE') throw new UnauthorizedException('Tài khoản đã bị tạm khoá. Vui lòng liên hệ hỗ trợ.');
    await this.db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    await this.audit(user.id, 'auth.login', undefined, ip);
    const { passwordHash: _p, status: _s, ...rest } = user;
    return rest;
  }

  async me(userId: string) {
    const user = await this.db.user.findFirst({ where: { id: userId, status: 'ACTIVE' }, select: userSelect });
    if (!user) throw new UnauthorizedException('Phiên đăng nhập không còn hợp lệ');
    return toSessionUser(user);
  }

  /* ───────── email verification ───────── */

  async sendVerification(userId: string, email: string, fullName: string) {
    const token = await this.issueToken(userId, 'EMAIL_VERIFICATION');
    const url = `${this.config.APP_URL}/xac-minh-email?token=${token}`;
    await this.mailer.send({
      to: email,
      subject: 'Xác minh địa chỉ email của bạn',
      html: emailLayout({
        title: `Chào ${escapeHtml(fullName)},`,
        body: '<p>Cảm ơn bạn đã tạo tài khoản. Hãy xác minh email để có thể gửi thiệp mời và nhận thông báo đơn hàng.</p>',
        cta: { label: 'Xác minh email', url },
        footer: 'Liên kết có hiệu lực trong 48 giờ.',
      }),
      text: `Xác minh email: ${url}`,
      tags: { type: 'verify_email' },
    });
  }

  async resendVerification(userId: string) {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true, fullName: true, emailVerifiedAt: true } });
    if (user.emailVerifiedAt) return { status: 'already_verified' as const };
    const recent = await this.db.authToken.count({ where: { userId, purpose: 'EMAIL_VERIFICATION', createdAt: { gt: new Date(Date.now() - 60_000) } } });
    if (recent) throw new BadRequestException('Vui lòng đợi một phút trước khi gửi lại');
    await this.sendVerification(userId, user.email, user.fullName);
    return { status: 'sent' as const };
  }

  async verifyEmail(token: string) {
    const row = await this.consumeToken(token, 'EMAIL_VERIFICATION');
    await this.db.user.update({ where: { id: row.userId }, data: { emailVerifiedAt: new Date() } });
    return { status: 'verified' as const };
  }

  /* ───────── password reset ───────── */

  async forgotPassword(email: string) {
    const user = await this.db.user.findUnique({ where: { email }, select: { id: true, fullName: true, status: true } });
    if (user && user.status === 'ACTIVE') {
      const token = await this.issueToken(user.id, 'PASSWORD_RESET');
      const url = `${this.config.APP_URL}/dat-lai-mat-khau?token=${token}`;
      await this.mailer.send({
        to: email,
        subject: 'Đặt lại mật khẩu',
        html: emailLayout({
          title: 'Đặt lại mật khẩu',
          body: `<p>Chào ${escapeHtml(user.fullName)}, chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.</p>`,
          cta: { label: 'Đặt mật khẩu mới', url },
          footer: 'Liên kết có hiệu lực trong 1 giờ. Nếu bạn không yêu cầu, hãy bỏ qua email này; mật khẩu của bạn không thay đổi.',
        }),
        text: `Đặt lại mật khẩu: ${url}`,
        tags: { type: 'password_reset' },
      });
      await this.audit(user.id, 'auth.password_reset_requested');
    }
    return { status: 'sent' as const }; // never reveal whether the account exists
  }

  async resetPassword(token: string, password: string) {
    const row = await this.consumeToken(token, 'PASSWORD_RESET');
    await this.db.$transaction([
      this.db.user.update({ where: { id: row.userId }, data: { passwordHash: await hashPassword(password), emailVerifiedAt: new Date() } }),
      this.db.session.updateMany({ where: { userId: row.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
      this.db.authToken.updateMany({ where: { userId: row.userId, purpose: 'PASSWORD_RESET', consumedAt: null }, data: { consumedAt: new Date() } }),
    ]);
    await this.audit(row.userId, 'auth.password_reset');
    return { status: 'reset' as const };
  }

  async changePassword(userId: string, current: string, next: string) {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId }, select: { passwordHash: true } });
    if (!user.passwordHash || !(await verifyPassword(current, user.passwordHash))) {
      throw new BadRequestException('Mật khẩu hiện tại không đúng');
    }
    await this.db.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(next) } });
    await this.audit(userId, 'auth.password_changed');
  }

  /* ───────── helpers ───────── */

  private async issueToken(userId: string, purpose: AuthTokenPurpose): Promise<string> {
    const token = randomToken(32);
    await this.db.authToken.create({
      data: { userId, purpose, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + TOKEN_TTL[purpose]) },
    });
    return token;
  }

  /** Single use: the conditional update makes concurrent redemption impossible. */
  private async consumeToken(token: string, purpose: AuthTokenPurpose) {
    const row = await this.db.authToken.findUnique({ where: { tokenHash: hashToken(token) } });
    if (!row || row.purpose !== purpose || row.consumedAt || row.expiresAt < new Date()) {
      throw new BadRequestException('Liên kết không hợp lệ hoặc đã hết hạn');
    }
    const { count } = await this.db.authToken.updateMany({ where: { id: row.id, consumedAt: null }, data: { consumedAt: new Date() } });
    if (count === 0) throw new BadRequestException('Liên kết đã được sử dụng');
    return row;
  }

  private async audit(actorId: string | null, action: string, changes?: Record<string, unknown>, ip?: string) {
    await this.db.auditLog
      .create({ data: { actorId, action, entity: 'User', entityId: actorId, changes: changes as object | undefined, ipAddress: ip } })
      .catch((e: Error) => this.logger.error(`audit failed: ${e.message}`));
  }
}
