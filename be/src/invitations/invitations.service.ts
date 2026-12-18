import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../core/config/env.js';
import { PrismaService } from '../core/prisma/prisma.service.js';
import { emailLayout, escapeHtml, Mailer } from '../core/mail/mailer.js';
import { hashPassword } from '../auth/password.js';
import { Prisma } from '../generated/prisma/client.js';
import type { DesignDocument } from '../templates/domain/design-document.schema.js';
import type { StoryDocument } from '../templates/domain/story-document.schema.js';
import { collectAssetIds } from '../designs/designs.service.js';
import { accessCode, mapGuestRows, parseCsv, slugify, type GuestRow } from './text.js';

export const MAX_GUESTS = 2000;

export type Venue = { name: string; address: string; mapUrl?: string; notes?: string };
export type RsvpQuestion = { id: string; label: string; type: 'text' | 'choice' | 'number'; options?: string[]; required: boolean };

export type InvitationSettings = {
  title?: string;
  slug?: string;
  privacy?: 'PUBLIC_LINK' | 'GUESTS_ONLY' | 'PASSWORD';
  passcode?: string | null;
  eventStartsAt?: string | null;
  eventEndsAt?: string | null;
  venues?: Venue[];
  rsvpEnabled?: boolean;
  rsvpDeadline?: string | null;
  rsvpQuestions?: RsvpQuestion[];
  defaultMaxCompanions?: number;
  allowGuestMessages?: boolean;
};

export type GuestInput = { fullName: string; salutation?: string | null; email?: string | null; phone?: string | null; group?: string | null; maxCompanions?: number | null; note?: string | null; tags?: string[] };

const fieldValue = (doc: DesignDocument, key: string) => doc.fields.find((f) => f.key === key)?.defaultValue?.trim() || '';

/** Event facts read from the card so the owner does not type them twice. */
export function eventFromDesign(doc: DesignDocument): { startsAt: Date | null; venues: Venue[] } {
  const at = fieldValue(doc, 'event_at');
  const d = at ? new Date(at) : null;
  const venue = fieldValue(doc, 'venue');
  const address = fieldValue(doc, 'address');
  return {
    startsAt: d && !Number.isNaN(d.getTime()) ? d : null,
    venues: venue || address ? [{ name: venue || address, address: address || venue, mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address || venue)}` }] : [],
  };
}

@Injectable()
export class InvitationsService {
  constructor(
    private readonly db: PrismaService,
    private readonly mailer: Mailer,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Loads an invitation the user owns, or 404 (never reveals others'). */
  async owned(userId: string, id: string) {
    const inv = await this.db.invitation.findFirst({ where: { id, ownerId: userId, status: { not: 'ARCHIVED' } } });
    if (!inv) throw new NotFoundException('Không tìm thấy thiệp mời');
    return inv;
  }

  private async hasLicense(userId: string, designId: string) {
    const n = await this.db.templateLicense.count({ where: { userId, revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }], orderItem: { designId } } });
    return n > 0;
  }

  private async uniqueSlug(base: string, excludeId?: string): Promise<string> {
    const root = slugify(base, 48);
    for (let i = 0; i < 20; i++) {
      const candidate = i === 0 ? root : `${root}-${accessCode(4)}`;
      const clash = await this.db.invitation.findFirst({ where: { slug: candidate, ...(excludeId ? { id: { not: excludeId } } : {}) }, select: { id: true } });
      if (!clash && !RESERVED.has(candidate)) return candidate;
    }
    throw new ConflictException('Không tạo được đường dẫn, vui lòng thử tên khác');
  }

  async create(userId: string, input: { designId: string; title?: string }) {
    const design = await this.db.design.findFirst({ where: { id: input.designId, userId, status: { not: 'ARCHIVED' } }, select: { id: true, title: true, document: true, invitations: { where: { status: { not: 'ARCHIVED' } }, select: { id: true } } } });
    if (!design) throw new NotFoundException('Không tìm thấy thiết kế');
    if (!(await this.hasLicense(userId, design.id))) throw new ForbiddenException('Hãy mua gói thiệp online cho thiết kế này để gửi cho khách mời');
    if (design.invitations.length) return { id: design.invitations[0].id, existing: true };
    const doc = design.document as DesignDocument;
    const ev = eventFromDesign(doc);
    const title = input.title?.trim() || design.title;
    const inv = await this.db.invitation.create({
      data: {
        ownerId: userId,
        designId: design.id,
        title,
        slug: await this.uniqueSlug(title),
        eventStartsAt: ev.startsAt,
        venues: ev.venues as Prisma.InputJsonValue,
        rsvpDeadline: ev.startsAt ? new Date(ev.startsAt.getTime() - 7 * 86400_000) : null,
      },
      select: { id: true },
    });
    return { id: inv.id, existing: false };
  }

  async list(userId: string) {
    const rows = await this.db.invitation.findMany({
      where: { ownerId: userId, status: { not: 'ARCHIVED' } },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true, slug: true, title: true, status: true, privacy: true, eventStartsAt: true, publishedAt: true, updatedAt: true,
        design: { select: { id: true, document: true, template: { select: { name: true, category: { select: { name: true } } } } } },
        _count: { select: { guests: true, views: true } },
      },
    });
    const ids = rows.map((r) => r.id);
    const rsvp = ids.length ? await this.db.rsvpResponse.groupBy({ by: ['invitationId', 'status'], where: { invitationId: { in: ids } }, _count: true }) : [];
    const opened = ids.length ? await this.db.guest.groupBy({ by: ['invitationId'], where: { invitationId: { in: ids }, firstViewedAt: { not: null } }, _count: true }) : [];
    return rows.map(({ design, _count, ...r }) => {
      const doc = design.document as DesignDocument;
      const mine = rsvp.filter((x) => x.invitationId === r.id);
      return {
        ...r,
        designId: design.id,
        template: design.template,
        preview: { ...doc, pages: doc.pages.slice(0, 1) },
        counts: {
          guests: _count.guests,
          views: _count.views,
          opened: opened.find((o) => o.invitationId === r.id)?._count ?? 0,
          attending: mine.find((x) => x.status === 'ATTENDING')?._count ?? 0,
          declined: mine.find((x) => x.status === 'DECLINED')?._count ?? 0,
          maybe: mine.find((x) => x.status === 'MAYBE')?._count ?? 0,
        },
      };
    });
  }

  async get(userId: string, id: string) {
    const inv = await this.db.invitation.findFirst({
      where: { id, ownerId: userId, status: { not: 'ARCHIVED' } },
      select: {
        id: true, slug: true, title: true, status: true, privacy: true, passcodeHash: true, eventStartsAt: true, eventEndsAt: true, timezone: true, venues: true,
        rsvpEnabled: true, rsvpDeadline: true, rsvpQuestions: true, defaultMaxCompanions: true, allowGuestMessages: true, publishedAt: true, snapshotRevision: true, updatedAt: true,
        design: { select: { id: true, title: true, revision: true, document: true, story: true, template: { select: { name: true, slug: true, supportsStory: true, supports3D: true } } } },
        groups: { orderBy: { sortOrder: 'asc' }, select: { id: true, name: true } },
      },
    });
    if (!inv) throw new NotFoundException('Không tìm thấy thiệp mời');
    const { passcodeHash, design, ...rest } = inv;
    const doc = design.document as DesignDocument;
    return {
      ...rest,
      hasPasscode: Boolean(passcodeHash),
      design: { id: design.id, title: design.title, template: design.template, hasStory: Boolean(design.story), preview: { ...doc, pages: doc.pages.slice(0, 1) } },
      /** The card was edited after the last publish: guests still see the old version. */
      outdated: inv.status !== 'DRAFT' && inv.snapshotRevision != null && inv.snapshotRevision !== design.revision,
      publicUrl: `${this.config.APP_URL}/i/${inv.slug}`,
    };
  }

  async update(userId: string, id: string, s: InvitationSettings) {
    const inv = await this.owned(userId, id);
    const data: Prisma.InvitationUpdateInput = {};
    if (s.title !== undefined) data.title = s.title.trim();
    if (s.slug !== undefined && s.slug !== inv.slug) {
      const slug = slugify(s.slug, 48);
      if (RESERVED.has(slug)) throw new BadRequestException('Đường dẫn này không dùng được');
      if (await this.db.invitation.findFirst({ where: { slug, id: { not: id } }, select: { id: true } })) throw new ConflictException('Đường dẫn đã có người dùng');
      data.slug = slug;
    }
    if (s.privacy !== undefined) data.privacy = s.privacy;
    if (s.passcode !== undefined) data.passcodeHash = s.passcode ? await hashPassword(s.passcode) : null;
    if ((s.privacy ?? inv.privacy) === 'PASSWORD' && !(s.passcode ?? inv.passcodeHash)) throw new BadRequestException('Vui lòng đặt mật khẩu cho thiệp');
    if (s.eventStartsAt !== undefined) data.eventStartsAt = s.eventStartsAt ? new Date(s.eventStartsAt) : null;
    if (s.eventEndsAt !== undefined) data.eventEndsAt = s.eventEndsAt ? new Date(s.eventEndsAt) : null;
    if (s.venues !== undefined) data.venues = s.venues as Prisma.InputJsonValue;
    if (s.rsvpEnabled !== undefined) data.rsvpEnabled = s.rsvpEnabled;
    if (s.rsvpDeadline !== undefined) data.rsvpDeadline = s.rsvpDeadline ? new Date(s.rsvpDeadline) : null;
    if (s.rsvpQuestions !== undefined) data.rsvpQuestions = s.rsvpQuestions as Prisma.InputJsonValue;
    if (s.defaultMaxCompanions !== undefined) data.defaultMaxCompanions = s.defaultMaxCompanions;
    if (s.allowGuestMessages !== undefined) data.allowGuestMessages = s.allowGuestMessages;
    await this.db.invitation.update({ where: { id }, data });
    return this.get(userId, id);
  }

  /**
   * Freezes the current card, story and envelope into what guests see.
   * Re-publishing after edits updates every guest link at once.
   */
  async publish(userId: string, id: string) {
    const inv = await this.owned(userId, id);
    const design = await this.db.design.findUniqueOrThrow({ where: { id: inv.designId }, select: { id: true, revision: true, document: true, story: true, experience: true } });
    if (!(await this.hasLicense(userId, design.id))) throw new ForbiddenException('Gói thiệp online của thiết kế này không còn hiệu lực');
    const doc = design.document as DesignDocument;
    const missing = doc.fields.filter((f) => f.required && !f.personalization && !(f.defaultValue ?? '').trim());
    if (missing.length) throw new BadRequestException(`Thiệp còn thiếu: ${missing.map((f) => f.label).join(', ')}`);
    const story = design.story as StoryDocument | null;
    const ids = [...collectAssetIds(doc, story)];
    const assets = ids.length ? await this.db.asset.findMany({ where: { id: { in: ids }, ownerId: userId, deletedAt: null }, select: { id: true, url: true } }) : [];
    await this.db.invitation.update({
      where: { id },
      data: {
        snapshot: { document: doc, story, assets: Object.fromEntries(assets.map((a) => [a.id, a.url])) } as unknown as Prisma.InputJsonValue,
        experience: (design.experience ?? undefined) as Prisma.InputJsonValue | undefined,
        snapshotRevision: design.revision,
        status: inv.status === 'CLOSED' ? 'CLOSED' : 'PUBLISHED',
        publishedAt: inv.publishedAt ?? new Date(),
      },
    });
    return this.get(userId, id);
  }

  async setStatus(userId: string, id: string, status: 'PUBLISHED' | 'CLOSED' | 'ARCHIVED') {
    const inv = await this.owned(userId, id);
    if (status !== 'ARCHIVED' && !inv.snapshot) throw new BadRequestException('Hãy phát hành thiệp trước');
    await this.db.invitation.update({ where: { id }, data: { status } });
  }

  /* ───────────── guests ───────────── */

  private async groupId(invitationId: string, name?: string | null) {
    const n = name?.trim();
    if (!n) return null;
    const g = await this.db.guestGroup.upsert({ where: { invitationId_name: { invitationId, name: n.slice(0, 60) } }, create: { invitationId, name: n.slice(0, 60) }, update: {}, select: { id: true } });
    return g.id;
  }

  private async uniqueGuestSlug(invitationId: string, fullName: string, taken?: Set<string>) {
    const base = slugify(fullName, 40);
    const used = taken ?? new Set((await this.db.guest.findMany({ where: { invitationId, slug: { startsWith: base } }, select: { slug: true } })).map((g) => g.slug));
    let slug = base;
    for (let i = 2; used.has(slug); i++) slug = `${base}-${i}`;
    used.add(slug);
    return slug;
  }

  guestSelect = {
    id: true, fullName: true, salutation: true, slug: true, accessCode: true, email: true, phone: true, maxCompanions: true, tags: true, note: true,
    deliveryStatus: true, firstViewedAt: true, lastViewedAt: true, viewCount: true, revokedAt: true, createdAt: true,
    group: { select: { id: true, name: true } },
    rsvp: { select: { status: true, companions: true, message: true, answers: true, respondedAt: true } },
  } as const;

  async guests(userId: string, id: string) {
    const inv = await this.owned(userId, id);
    const guests = await this.db.guest.findMany({ where: { invitationId: id }, orderBy: [{ group: { sortOrder: 'asc' } }, { createdAt: 'asc' }], select: this.guestSelect });
    return guests.map((g) => ({ ...g, link: this.guestLink(inv.slug, g.slug, g.accessCode) }));
  }

  guestLink(invSlug: string, guestSlug: string, code: string) {
    return `${this.config.APP_URL}/i/${invSlug}/${guestSlug}-${code}`;
  }

  async addGuest(userId: string, id: string, input: GuestInput) {
    const inv = await this.owned(userId, id);
    if ((await this.db.guest.count({ where: { invitationId: id } })) >= MAX_GUESTS) throw new BadRequestException(`Tối đa ${MAX_GUESTS} khách mỗi thiệp`);
    const g = await this.db.guest.create({
      data: {
        invitationId: id,
        fullName: input.fullName.trim(),
        salutation: input.salutation?.trim() || null,
        slug: await this.uniqueGuestSlug(id, input.fullName),
        accessCode: accessCode(),
        email: input.email || null,
        phone: input.phone || null,
        maxCompanions: input.maxCompanions ?? null,
        note: input.note || null,
        tags: input.tags ?? [],
        groupId: await this.groupId(id, input.group),
      },
      select: this.guestSelect,
    });
    return { ...g, link: this.guestLink(inv.slug, g.slug, g.accessCode) };
  }

  async updateGuest(userId: string, id: string, guestId: string, input: Partial<GuestInput>) {
    const inv = await this.owned(userId, id);
    const exists = await this.db.guest.findFirst({ where: { id: guestId, invitationId: id }, select: { id: true } });
    if (!exists) throw new NotFoundException('Không tìm thấy khách');
    const g = await this.db.guest.update({
      where: { id: guestId },
      data: {
        ...(input.fullName !== undefined ? { fullName: input.fullName.trim() } : {}),
        ...(input.salutation !== undefined ? { salutation: input.salutation?.trim() || null } : {}),
        ...(input.email !== undefined ? { email: input.email || null } : {}),
        ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
        ...(input.maxCompanions !== undefined ? { maxCompanions: input.maxCompanions } : {}),
        ...(input.note !== undefined ? { note: input.note || null } : {}),
        ...(input.tags !== undefined ? { tags: input.tags } : {}),
        ...(input.group !== undefined ? { groupId: await this.groupId(id, input.group) } : {}),
      },
      select: this.guestSelect,
    });
    return { ...g, link: this.guestLink(inv.slug, g.slug, g.accessCode) };
  }

  async removeGuests(userId: string, id: string, guestIds: string[]) {
    await this.owned(userId, id);
    const { count } = await this.db.guest.deleteMany({ where: { id: { in: guestIds }, invitationId: id } });
    return { removed: count };
  }

  /** Issues a new code: the old personal link stops working immediately. */
  async resetLink(userId: string, id: string, guestId: string) {
    const inv = await this.owned(userId, id);
    const g = await this.db.guest.updateMany({ where: { id: guestId, invitationId: id }, data: { accessCode: accessCode(), revokedAt: null } });
    if (!g.count) throw new NotFoundException('Không tìm thấy khách');
    const guest = await this.db.guest.findUniqueOrThrow({ where: { id: guestId }, select: this.guestSelect });
    return { ...guest, link: this.guestLink(inv.slug, guest.slug, guest.accessCode) };
  }

  /** CSV import: validates every row, imports the valid ones, reports the rest. */
  async importCsv(userId: string, id: string, fileName: string, csv: string, dryRun: boolean) {
    await this.owned(userId, id);
    const { guests, errors } = mapGuestRows(parseCsv(csv));
    const existing = await this.db.guest.count({ where: { invitationId: id } });
    if (existing + guests.length > MAX_GUESTS) throw new BadRequestException(`Danh sách vượt quá ${MAX_GUESTS} khách`);
    if (dryRun) return { totalRows: guests.length + errors.length, valid: guests.length, errors, preview: guests.slice(0, 20) };

    const job = await this.db.guestImport.create({ data: { invitationId: id, fileName: fileName.slice(0, 200), status: 'PROCESSING', totalRows: guests.length + errors.length } });
    const groups = new Map<string, string | null>();
    for (const name of new Set(guests.map((g) => g.group).filter(Boolean) as string[])) groups.set(name, await this.groupId(id, name));
    const taken = new Set((await this.db.guest.findMany({ where: { invitationId: id }, select: { slug: true } })).map((g) => g.slug));
    const data = [];
    for (const g of guests as GuestRow[]) {
      data.push({
        invitationId: id,
        fullName: g.fullName,
        salutation: g.salutation ?? null,
        slug: await this.uniqueGuestSlug(id, g.fullName, taken),
        accessCode: accessCode(),
        email: g.email ?? null,
        phone: g.phone ?? null,
        maxCompanions: g.maxCompanions ?? null,
        note: g.note ?? null,
        tags: g.tags ?? [],
        groupId: g.group ? (groups.get(g.group) ?? null) : null,
      });
    }
    const { count } = await this.db.guest.createMany({ data });
    await this.db.guestImport.update({ where: { id: job.id }, data: { status: count ? 'COMPLETED' : 'FAILED', importedRows: count, errors: errors as Prisma.InputJsonValue } });
    return { totalRows: guests.length + errors.length, imported: count, errors };
  }

  async exportCsv(userId: string, id: string): Promise<string> {
    const list = await this.guests(userId, id);
    const esc = (v: unknown) => {
      const s = v == null ? '' : String(v);
      return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rsvpLabel = { ATTENDING: 'Tham dự', DECLINED: 'Không tham dự', MAYBE: 'Chưa chắc' } as const;
    const head = ['Họ tên', 'Xưng hô', 'Nhóm', 'Email', 'Số điện thoại', 'Phản hồi', 'Số người đi cùng', 'Lời nhắn', 'Đã xem', 'Lượt xem', 'Đường dẫn riêng'];
    const rows = list.map((g) => [g.fullName, g.salutation, g.group?.name, g.email, g.phone, g.rsvp ? rsvpLabel[g.rsvp.status] : 'Chưa phản hồi', g.rsvp?.companions ?? '', g.rsvp?.message, g.firstViewedAt ? 'Có' : 'Chưa', g.viewCount, g.link]);
    return '\uFEFF' + [head, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
  }

  /** Records that a guest was sent their link through a manual channel (Zalo, copy, QR …). */
  async markSent(userId: string, id: string, guestIds: string[], channel: 'ZALO' | 'MESSENGER' | 'SMS' | 'COPY_LINK' | 'QR') {
    await this.owned(userId, id);
    const guests = await this.db.guest.findMany({ where: { id: { in: guestIds }, invitationId: id }, select: { id: true, deliveryStatus: true } });
    await this.db.delivery.createMany({ data: guests.map((g) => ({ guestId: g.id, channel, status: 'SENT' as const })) });
    await this.db.guest.updateMany({ where: { id: { in: guests.filter((g) => g.deliveryStatus === 'NOT_SENT' || g.deliveryStatus === 'FAILED').map((g) => g.id) } }, data: { deliveryStatus: 'SENT' } });
    return { marked: guests.length };
  }

  /** Emails personal links to the selected guests who have an address. */
  async sendEmails(userId: string, id: string, guestIds: string[], message?: string) {
    const inv = await this.owned(userId, id);
    if (inv.status === 'DRAFT' || !inv.snapshot) throw new BadRequestException('Hãy phát hành thiệp trước khi gửi');
    const owner = await this.db.user.findUniqueOrThrow({ where: { id: userId }, select: { fullName: true } });
    const guests = await this.db.guest.findMany({ where: { id: { in: guestIds }, invitationId: id, email: { not: null }, revokedAt: null }, select: { id: true, fullName: true, salutation: true, email: true, slug: true, accessCode: true, deliveryStatus: true } });
    let sent = 0;
    const failed: string[] = [];
    for (const g of guests) {
      const link = this.guestLink(inv.slug, g.slug, g.accessCode);
      const res = await this.mailer.send({
        to: g.email!,
        subject: `${owner.fullName} trân trọng kính mời ${g.salutation || g.fullName}`,
        html: emailLayout({
          title: inv.title,
          body: `<p>Kính gửi ${escapeHtml(g.salutation || g.fullName)},</p>${message ? `<p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>` : `<p>${escapeHtml(owner.fullName)} trân trọng gửi đến bạn thiệp mời <strong>${escapeHtml(inv.title)}</strong>. Mời bạn mở thiệp và xác nhận tham dự.</p>`}`,
          cta: { label: 'Mở thiệp mời', url: link },
          footer: 'Đường dẫn này dành riêng cho bạn, vui lòng không chia sẻ.',
        }),
        text: `Kính gửi ${g.salutation || g.fullName},\n\nMời bạn mở thiệp: ${link}`,
        tags: { type: 'invitation' },
      });
      await this.db.delivery.create({ data: { guestId: g.id, channel: 'EMAIL', status: res.delivered ? 'SENT' : 'FAILED', providerMessageId: res.id, error: res.error } });
      if (res.delivered) {
        sent++;
        if (g.deliveryStatus === 'NOT_SENT' || g.deliveryStatus === 'FAILED') await this.db.guest.update({ where: { id: g.id }, data: { deliveryStatus: 'SENT' } });
      } else failed.push(g.fullName);
    }
    return { sent, failed, skipped: guestIds.length - guests.length };
  }

  /* ───────────── analytics ───────────── */

  async stats(userId: string, id: string) {
    const inv = await this.owned(userId, id);
    const since = new Date(Date.now() - 30 * 86400_000);
    const [guestTotals, opened, sent, rsvps, companions, views, devices, perDay, recentRsvps, avgDuration, scenes] = await Promise.all([
      this.db.guest.count({ where: { invitationId: id } }),
      this.db.guest.count({ where: { invitationId: id, firstViewedAt: { not: null } } }),
      this.db.guest.count({ where: { invitationId: id, deliveryStatus: { not: 'NOT_SENT' } } }),
      this.db.rsvpResponse.groupBy({ by: ['status'], where: { invitationId: id }, _count: true }),
      this.db.rsvpResponse.aggregate({ where: { invitationId: id, status: 'ATTENDING' }, _sum: { companions: true }, _count: true }),
      this.db.invitationView.count({ where: { invitationId: id } }),
      this.db.invitationView.groupBy({ by: ['device'], where: { invitationId: id }, _count: true }),
      this.db.$queryRaw<{ day: Date; views: bigint; uniques: bigint }[]>`
        SELECT date_trunc('day', "viewedAt" AT TIME ZONE 'Asia/Ho_Chi_Minh') AS day, count(*) AS views, count(DISTINCT "sessionKey") AS uniques
        FROM "InvitationView" WHERE "invitationId" = ${id} AND "viewedAt" >= ${since}
        GROUP BY 1 ORDER BY 1`,
      this.db.rsvpResponse.findMany({ where: { invitationId: id }, orderBy: { updatedAt: 'desc' }, take: 8, select: { id: true, respondentName: true, status: true, companions: true, message: true, updatedAt: true } }),
      this.db.invitationView.aggregate({ where: { invitationId: id, durationMs: { not: null } }, _avg: { durationMs: true } }),
      this.db.invitationView.groupBy({ by: ['maxSceneIndex'], where: { invitationId: id, maxSceneIndex: { not: null } }, _count: true }),
    ]);
    const count = (s: string) => rsvps.find((r) => r.status === s)?._count ?? 0;
    const story = (inv.snapshot as { story?: StoryDocument | null } | null)?.story;
    // Scene reach: share of views that got at least as far as each scene.
    const totalWithScene = scenes.reduce((s, r) => s + r._count, 0);
    const reach = story
      ? story.scenes.map((sc, i) => ({ name: sc.name, share: totalWithScene ? scenes.filter((r) => (r.maxSceneIndex ?? -1) >= i).reduce((s, r) => s + r._count, 0) / totalWithScene : 0 }))
      : [];
    return {
      guests: guestTotals,
      sent,
      opened,
      responded: count('ATTENDING') + count('DECLINED') + count('MAYBE'),
      rsvp: { attending: count('ATTENDING'), declined: count('DECLINED'), maybe: count('MAYBE') },
      headcount: (companions._count ?? 0) + (companions._sum.companions ?? 0),
      views,
      avgDurationSec: Math.round((avgDuration._avg.durationMs ?? 0) / 1000),
      devices: devices.map((d) => ({ device: d.device ?? 'unknown', count: d._count })),
      perDay: perDay.map((d) => ({ day: d.day.toISOString().slice(0, 10), views: Number(d.views), uniques: Number(d.uniques) })),
      reach,
      recentRsvps,
    };
  }

  /** Guestbook messages, with moderation (hide) for the owner. */
  async messages(userId: string, id: string) {
    await this.owned(userId, id);
    return this.db.rsvpResponse.findMany({ where: { invitationId: id, message: { not: null } }, orderBy: { updatedAt: 'desc' }, select: { id: true, respondentName: true, status: true, message: true, updatedAt: true, answers: true } });
  }
}

/** Slugs that would collide with app routes or look official. */
const RESERVED = new Set(['admin', 'api', 'moi', 'preview', 'xem-truoc', 'thiep', 'mau', 'login', 'dang-nhap', 'static']);

