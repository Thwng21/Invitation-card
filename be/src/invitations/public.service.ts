import { BadRequestException, ForbiddenException, GoneException, Inject, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { APP_CONFIG, type AppConfig } from '../core/config/env.js';
import { PrismaService } from '../core/prisma/prisma.service.js';
import { NotificationsService } from '../core/notify/notifications.service.js';
import { verifyPassword } from '../auth/password.js';
import type { Prisma } from '../generated/prisma/client.js';
import { parseGuestToken } from './text.js';
import type { RsvpQuestion } from './invitations.service.js';

export type RsvpInput = { guest?: string; passcode?: string; name?: string; status: 'ATTENDING' | 'DECLINED' | 'MAYBE'; companions: number; message?: string; contact?: string; answers?: Record<string, string | number> };

/**
 * Everything a guest (anonymous visitor) can do. A guest link
 * "/i/{slug}/{guestSlug}-{accessCode}" authorises the personalised view and
 * the RSVP; the readable part is cosmetic and never trusted on its own.
 */
@Injectable()
export class PublicInvitationsService {
  constructor(
    private readonly db: PrismaService,
    private readonly notifications: NotificationsService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  private async load(slug: string) {
    const inv = await this.db.invitation.findUnique({ where: { slug } });
    if (!inv || inv.status === 'DRAFT' || !inv.snapshot) throw new NotFoundException('Không tìm thấy thiệp mời');
    if (inv.status === 'ARCHIVED') throw new GoneException('Thiệp mời này đã được gỡ');
    return inv;
  }

  private async guestFor(invitationId: string, token?: string) {
    if (!token) return null;
    const code = parseGuestToken(token);
    if (!code) return null;
    const g = await this.db.guest.findUnique({ where: { accessCode: code } });
    if (!g || g.invitationId !== invitationId || g.revokedAt) return null;
    return g;
  }

  /** Access check shared by view and RSVP. */
  private async authorise(inv: Awaited<ReturnType<PublicInvitationsService['load']>>, guestToken?: string, passcode?: string) {
    const guest = await this.guestFor(inv.id, guestToken);
    if (guestToken && !guest) throw new ForbiddenException('Đường dẫn cá nhân không hợp lệ hoặc đã được thay đổi. Vui lòng liên hệ chủ tiệc để nhận đường dẫn mới.');
    if (!guest) {
      if (inv.privacy === 'GUESTS_ONLY') throw new ForbiddenException('Thiệp mời này chỉ mở được bằng đường dẫn riêng gửi cho từng khách.');
      if (inv.privacy === 'PASSWORD') {
        if (!passcode) throw new UnauthorizedException('Vui lòng nhập mật khẩu của thiệp mời');
        if (!inv.passcodeHash || !(await verifyPassword(passcode, inv.passcodeHash))) throw new UnauthorizedException('Mật khẩu không đúng');
      }
    }
    return guest;
  }

  async view(slug: string, guestToken?: string, passcode?: string) {
    const inv = await this.load(slug);
    const guest = await this.authorise(inv, guestToken, passcode);
    const rsvp = guest ? await this.db.rsvpResponse.findUnique({ where: { guestId: guest.id }, select: { status: true, companions: true, message: true, answers: true, contact: true } }) : null;
    const host = await this.db.user.findUnique({ where: { id: inv.ownerId }, select: { fullName: true } });
    const messages = inv.allowGuestMessages
      ? await this.db.rsvpResponse.findMany({ where: { invitationId: inv.id, message: { not: null }, status: { not: 'DECLINED' } }, orderBy: { updatedAt: 'desc' }, take: 40, select: { id: true, respondentName: true, message: true, updatedAt: true } })
      : [];
    const deadlinePassed = inv.rsvpDeadline ? inv.rsvpDeadline < new Date() : false;
    return {
      slug: inv.slug,
      title: inv.title,
      status: inv.status,
      hostName: host?.fullName ?? '',
      eventStartsAt: inv.eventStartsAt,
      eventEndsAt: inv.eventEndsAt,
      timezone: inv.timezone,
      venues: inv.venues ?? [],
      snapshot: inv.snapshot,
      experience: inv.experience,
      noIndex: inv.noIndex,
      guest: guest ? { name: guest.fullName, salutation: guest.salutation || guest.fullName, maxCompanions: guest.maxCompanions ?? inv.defaultMaxCompanions } : null,
      rsvp: {
        enabled: inv.rsvpEnabled && inv.status === 'PUBLISHED',
        open: inv.rsvpEnabled && inv.status === 'PUBLISHED' && !deadlinePassed,
        deadline: inv.rsvpDeadline,
        questions: (inv.rsvpQuestions ?? []) as RsvpQuestion[],
        maxCompanions: guest ? (guest.maxCompanions ?? inv.defaultMaxCompanions) : inv.defaultMaxCompanions,
        anonymousAllowed: inv.privacy !== 'GUESTS_ONLY',
        mine: rsvp,
      },
      messages,
      allowGuestMessages: inv.allowGuestMessages,
    };
  }

  /** One view row per page load; counted per guest for delivery status. */
  async recordView(slug: string, input: { guest?: string; sessionKey: string; device?: string; referrer?: string }, meta: { ip?: string; userAgent?: string }) {
    const inv = await this.load(slug);
    const guest = await this.guestFor(inv.id, input.guest);
    // De-duplicate reloads: one view per device session per 30 minutes.
    const recent = await this.db.invitationView.findFirst({ where: { invitationId: inv.id, sessionKey: input.sessionKey, viewedAt: { gt: new Date(Date.now() - 30 * 60_000) } }, select: { id: true } });
    if (recent) return { viewId: recent.id };
    const view = await this.db.invitationView.create({
      data: {
        invitationId: inv.id,
        guestId: guest?.id,
        sessionKey: input.sessionKey,
        ipHash: meta.ip ? createHash('sha256').update(this.config.ANALYTICS_IP_SALT + meta.ip).digest('hex').slice(0, 32) : null,
        userAgent: meta.userAgent?.slice(0, 300),
        referrer: input.referrer?.slice(0, 300),
        device: input.device,
      },
      select: { id: true },
    });
    if (guest) {
      const now = new Date();
      await this.db.guest.update({
        where: { id: guest.id },
        data: { viewCount: { increment: 1 }, lastViewedAt: now, ...(guest.firstViewedAt ? {} : { firstViewedAt: now }), ...(guest.deliveryStatus !== 'OPENED' ? { deliveryStatus: 'OPENED' } : {}) },
      });
      if (!guest.firstViewedAt) {
        await this.notifications.notify(inv.ownerId, { type: 'invitation.opened', title: `${guest.salutation || guest.fullName} vừa mở thiệp`, body: inv.title, data: { invitationId: inv.id, guestId: guest.id } });
      }
    }
    return { viewId: view.id };
  }

  async progress(viewId: string, sessionKey: string, input: { maxSceneIndex?: number; durationMs?: number }) {
    const v = await this.db.invitationView.findUnique({ where: { id: viewId }, select: { sessionKey: true, maxSceneIndex: true, durationMs: true } });
    if (!v || v.sessionKey !== sessionKey) return;
    await this.db.invitationView.update({
      where: { id: viewId },
      data: {
        maxSceneIndex: Math.max(v.maxSceneIndex ?? -1, input.maxSceneIndex ?? -1) >= 0 ? Math.max(v.maxSceneIndex ?? -1, input.maxSceneIndex ?? -1) : undefined,
        durationMs: Math.min(6 * 3600_000, Math.max(v.durationMs ?? 0, input.durationMs ?? 0)),
      },
    });
  }

  async rsvp(slug: string, input: RsvpInput) {
    const inv = await this.load(slug);
    const guest = await this.authorise(inv, input.guest, input.passcode);
    if (!inv.rsvpEnabled || inv.status !== 'PUBLISHED') throw new BadRequestException('Thiệp mời này không nhận phản hồi');
    if (inv.rsvpDeadline && inv.rsvpDeadline < new Date()) throw new BadRequestException('Đã hết hạn xác nhận tham dự');
    if (!guest && !input.name?.trim()) throw new BadRequestException('Vui lòng cho biết tên của bạn');
    if (!inv.allowGuestMessages && input.message) input.message = undefined;

    const max = guest ? (guest.maxCompanions ?? inv.defaultMaxCompanions) : inv.defaultMaxCompanions;
    const companions = input.status === 'ATTENDING' ? Math.min(Math.max(0, input.companions), max) : 0;
    if (input.status === 'ATTENDING' && input.companions > max) throw new BadRequestException(max ? `Thiệp mời dành cho bạn và tối đa ${max} người đi cùng` : 'Thiệp mời này dành riêng cho bạn');

    const questions = (inv.rsvpQuestions ?? []) as RsvpQuestion[];
    const answers: Record<string, string | number> = {};
    for (const q of questions) {
      const a = input.answers?.[q.id];
      if (a == null || a === '') {
        if (q.required && input.status === 'ATTENDING') throw new BadRequestException(`Vui lòng trả lời: ${q.label}`);
        continue;
      }
      if (q.type === 'number' && (typeof a !== 'number' || !Number.isFinite(a))) throw new BadRequestException(`"${q.label}" cần là một số`);
      if (q.type === 'choice' && !q.options?.includes(String(a))) throw new BadRequestException(`Lựa chọn không hợp lệ cho "${q.label}"`);
      answers[q.id] = typeof a === 'string' ? a.slice(0, 500) : a;
    }

    const data = {
      invitationId: inv.id,
      respondentName: guest ? guest.salutation || guest.fullName : input.name!.trim().slice(0, 120),
      status: input.status,
      companions,
      // Omitted = keep what they wrote before; empty string = remove it.
      message: input.message === undefined ? undefined : input.message.trim() || null,
      contact: input.contact === undefined ? undefined : input.contact.trim() || null,
      answers: answers as Prisma.InputJsonValue,
    };
    const existed = guest ? await this.db.rsvpResponse.findUnique({ where: { guestId: guest.id }, select: { status: true } }) : null;
    const res = guest
      ? await this.db.rsvpResponse.upsert({ where: { guestId: guest.id }, create: { ...data, guestId: guest.id }, update: data, select: { id: true, status: true, companions: true } })
      : await this.db.rsvpResponse.create({ data, select: { id: true, status: true, companions: true } });

    if (!existed || existed.status !== res.status) {
      const label = { ATTENDING: 'sẽ tham dự', DECLINED: 'không thể tham dự', MAYBE: 'chưa chắc chắn tham dự' }[res.status];
      await this.notifications.notify(inv.ownerId, {
        type: 'rsvp.received',
        title: `${data.respondentName} ${label}${res.companions ? ` (+${res.companions})` : ''}`,
        body: data.message ?? inv.title,
        data: { invitationId: inv.id },
      });
    }
    return res;
  }
}
