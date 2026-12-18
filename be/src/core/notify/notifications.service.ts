import { Inject, Injectable, Logger } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../config/env.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { emailLayout, escapeHtml, Mailer } from '../mail/mailer.js';

export type Notice = {
  type: string;
  title: string;
  body?: string;
  data?: Record<string, unknown>;
  /** Also email the user. `path` is the in-app link for the call to action. */
  email?: { subject: string; html?: string; cta?: { label: string; path: string } };
};

/**
 * In-app notifications (bell in the account area) plus optional email. Never
 * throws: a notification failure must not roll back the business action.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly db: PrismaService,
    private readonly mailer: Mailer,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async notify(userId: string, n: Notice): Promise<void> {
    try {
      await this.db.notification.create({ data: { userId, type: n.type, title: n.title, body: n.body, data: (n.data ?? undefined) as object | undefined } });
      if (n.email) {
        const user = await this.db.user.findUnique({ where: { id: userId }, select: { email: true, fullName: true } });
        if (user) {
          await this.mailer.send({
            to: user.email,
            subject: n.email.subject,
            html: emailLayout({
              title: n.title,
              body: n.email.html ?? `<p>Chào ${escapeHtml(user.fullName)},</p><p>${escapeHtml(n.body ?? '')}</p>`,
              cta: n.email.cta ? { label: n.email.cta.label, url: `${this.config.APP_URL}${n.email.cta.path}` } : undefined,
            }),
            text: `${n.title}\n\n${n.body ?? ''}`,
            tags: { type: n.type.replace(/[^a-z0-9_]/gi, '_') },
          });
        }
      }
    } catch (e) {
      this.logger.error(`notify ${n.type} failed: ${(e as Error).message}`);
    }
  }

  list(userId: string) {
    return this.db.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 });
  }

  unread(userId: string) {
    return this.db.notification.count({ where: { userId, readAt: null } });
  }

  async markRead(userId: string, id?: string) {
    await this.db.notification.updateMany({ where: { userId, readAt: null, ...(id ? { id } : {}) }, data: { readAt: new Date() } });
  }
}
