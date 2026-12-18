import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { APP_CONFIG, type AppConfig } from '../core/config/env.js';
import { emailLayout, Mailer } from '../core/mail/mailer.js';
import { PrismaService } from '../core/prisma/prisma.service.js';
import { hashToken, randomToken } from '../core/auth/tokens.service.js';

/**
 * Double opt-in newsletter. A subscription stays PENDING until the address
 * owner clicks the confirmation link; unsubscribe links are stateless HMACs.
 * Responses never reveal whether an address was already subscribed.
 */
@Injectable()
export class NewsletterService {
  constructor(
    private readonly db: PrismaService,
    private readonly mailer: Mailer,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async subscribe(email: string, source?: string) {
    const normalized = email.trim().toLowerCase();
    const existing = await this.db.newsletterSubscriber.findUnique({ where: { email: normalized } });
    if (existing?.status === 'SUBSCRIBED') return { status: 'pending_confirmation' as const };

    const token = randomToken(24);
    await this.db.newsletterSubscriber.upsert({
      where: { email: normalized },
      create: { email: normalized, source, confirmTokenHash: hashToken(token) },
      update: { status: 'PENDING', confirmTokenHash: hashToken(token), unsubscribedAt: null },
    });

    const url = `${this.config.APP_URL}/ban-tin/xac-nhan?token=${token}`;
    await this.mailer.send({
      to: normalized,
      subject: 'Xác nhận đăng ký nhận thư từ Thiệp Mời',
      html: emailLayout({
        title: 'Một bước nữa thôi',
        body: '<p>Cảm ơn bạn đã quan tâm. Hãy xác nhận địa chỉ email để nhận những bộ sưu tập mới, câu chuyện thiết kế và ưu đãi dành riêng cho người đăng ký.</p>',
        cta: { label: 'Xác nhận đăng ký', url },
        footer: 'Nếu bạn không đăng ký, hãy bỏ qua email này.',
      }),
      text: `Xác nhận đăng ký: ${url}`,
      tags: { type: 'newsletter_confirm' },
    });
    return { status: 'pending_confirmation' as const };
  }

  async confirm(token: string) {
    const sub = await this.db.newsletterSubscriber.findUnique({ where: { confirmTokenHash: hashToken(token) } });
    if (!sub) throw new BadRequestException('Liên kết xác nhận không hợp lệ hoặc đã được sử dụng');
    await this.db.newsletterSubscriber.update({
      where: { id: sub.id },
      data: { status: 'SUBSCRIBED', confirmedAt: new Date(), confirmTokenHash: null },
    });
    return { email: sub.email, status: 'subscribed' as const, unsubscribeToken: this.unsubscribeToken(sub.email) };
  }

  async unsubscribe(email: string, token: string) {
    const normalized = email.trim().toLowerCase();
    const expected = Buffer.from(this.unsubscribeToken(normalized));
    const given = Buffer.from(token);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
      throw new BadRequestException('Liên kết huỷ đăng ký không hợp lệ');
    }
    await this.db.newsletterSubscriber.updateMany({
      where: { email: normalized },
      data: { status: 'UNSUBSCRIBED', unsubscribedAt: new Date() },
    });
    return { status: 'unsubscribed' as const };
  }

  unsubscribeToken(email: string): string {
    return createHmac('sha256', this.config.APP_ENCRYPTION_KEY).update(`unsub:${email}`).digest('base64url');
  }
}
