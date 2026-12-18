import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { PrismaService } from '../core/prisma/prisma.service.js';
import { designDocumentSchema, eachLayer, type DesignDocument } from '../templates/domain/design-document.schema.js';
import { findLockViolations, deepEqual } from '../templates/domain/design-locks.js';
import { findStoryViolations, storyDocumentSchema, type StoryDocument } from '../templates/domain/story-document.schema.js';
import { experienceSchema, type Experience3D } from '../templates/domain/experience.schema.js';
import { formatZodIssues } from '../templates/domain/common.schema.js';
import type { SaveDesignInput } from './designs.schemas.js';

const MAX_DESIGNS = 200;
/** Autosaves closer together than this overwrite history less often. */
const REVISION_INTERVAL_MS = 2 * 60_000;

const listSelect = {
  id: true,
  title: true,
  kind: true,
  status: true,
  revision: true,
  document: true,
  updatedAt: true,
  createdAt: true,
  template: { select: { id: true, slug: true, name: true, supportsStory: true, supports3D: true, category: { select: { slug: true, name: true } } } },
} as const;

@Injectable()
export class DesignsService {
  constructor(private readonly db: PrismaService) {}

  async create(userId: string, templateId: string, title?: string) {
    const count = await this.db.design.count({ where: { userId, status: { not: 'ARCHIVED' } } });
    if (count >= MAX_DESIGNS) throw new BadRequestException(`Bạn đã có ${MAX_DESIGNS} thiết kế. Hãy lưu trữ bớt trước khi tạo mới.`);
    const template = await this.db.template.findFirst({
      where: { id: templateId, status: 'PUBLISHED', publishedVersionId: { not: null } },
      select: { id: true, name: true, publishedVersion: { select: { id: true, design: true, story: true, experience: true } } },
    });
    if (!template?.publishedVersion) throw new NotFoundException('Không tìm thấy mẫu thiệp');
    const v = template.publishedVersion;
    return this.db.design.create({
      data: {
        userId,
        templateId: template.id,
        templateVersionId: v.id,
        kind: 'CARD',
        title: title ?? template.name,
        document: v.design as object,
        story: (v.story as object | null) ?? undefined,
        experience: (v.experience as object | null) ?? undefined,
      },
      select: { id: true },
    });
  }

  async list(userId: string, status?: 'DRAFT' | 'FINAL' | 'ARCHIVED') {
    const rows = await this.db.design.findMany({
      where: { userId, status: status ?? { not: 'ARCHIVED' } },
      orderBy: { updatedAt: 'desc' },
      select: listSelect,
      take: MAX_DESIGNS,
    });
    const assets = await this.assetMap(userId, rows.map((r) => firstPage(r.document as DesignDocument)));
    return rows.map(({ document, ...r }) => ({ ...r, preview: firstPage(document as DesignDocument), assets: pick(assets, firstPage(document as DesignDocument)) }));
  }

  async get(userId: string, id: string) {
    const d = await this.db.design.findUnique({
      where: { id },
      select: {
        ...listSelect,
        userId: true,
        story: true,
        experience: true,
        templateVersion: { select: { id: true, version: true, design: true, story: true, experience: true } },
        invitations: { select: { id: true, slug: true, status: true } },
      },
    });
    if (!d || d.userId !== userId) throw new NotFoundException('Không tìm thấy thiết kế');
    const { userId: _u, templateVersion, ...rest } = d;
    const docs = [d.document as DesignDocument];
    const license = await this.db.templateLicense.findFirst({
      where: { userId, templateId: d.template.id, revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }], orderItem: { designId: id } },
      select: { id: true, grantedAt: true },
    });
    const printOrders = await this.db.orderItem.count({ where: { designId: id, productType: 'PHYSICAL', order: { userId, paidAt: { not: null } } } });
    return {
      ...rest,
      license,
      hasPrintOrder: printOrders > 0,
      template: { ...d.template, version: templateVersion.version, design: templateVersion.design, story: templateVersion.story, experience: templateVersion.experience },
      assets: await this.assetMap(userId, docs, d.story as StoryDocument | null),
    };
  }

  /** Validates, checks template locks and saves with optimistic concurrency. */
  async save(userId: string, id: string, input: SaveDesignInput) {
    const current = await this.db.design.findUnique({
      where: { id },
      select: { userId: true, revision: true, status: true, document: true, story: true, experience: true, templateVersion: { select: { design: true, story: true, experience: true } } },
    });
    if (!current || current.userId !== userId) throw new NotFoundException('Không tìm thấy thiết kế');
    if (current.status === 'ARCHIVED') throw new BadRequestException('Thiết kế đã được lưu trữ');
    if (current.revision !== input.revision) {
      throw new ConflictException({ message: 'Thiết kế vừa được thay đổi ở một cửa sổ khác. Hãy tải lại để xem bản mới nhất.', revision: current.revision });
    }

    const tplDesign = current.templateVersion.design as DesignDocument;
    const data: { title?: string; document?: object; story?: object | null; experience?: object | null } = {};

    if (input.title) data.title = input.title;

    let document = current.document as DesignDocument;
    if (input.document !== undefined) {
      const parsed = designDocumentSchema.safeParse(input.document);
      if (!parsed.success) throw new UnprocessableEntityException({ message: 'Thiết kế không hợp lệ', issues: formatZodIssues(parsed.error) });
      const violations = findLockViolations(tplDesign, parsed.data);
      if (violations.length) throw new UnprocessableEntityException({ message: 'Thay đổi này không được mẫu cho phép', violations });
      document = parsed.data;
      data.document = document as object;
    }

    if (input.story !== undefined) {
      const tplStory = current.templateVersion.story as StoryDocument | null;
      if (input.story === null) {
        data.story = null;
      } else {
        if (!tplStory) throw new BadRequestException('Mẫu này không có trang kể chuyện');
        const parsed = storyDocumentSchema.safeParse(input.story);
        if (!parsed.success) throw new UnprocessableEntityException({ message: 'Trang kể chuyện không hợp lệ', issues: formatZodIssues(parsed.error) });
        const violations = findStoryViolations(tplStory, parsed.data);
        if (violations.length) throw new UnprocessableEntityException({ message: 'Thay đổi này không được mẫu cho phép', violations: violations.map((message) => ({ rule: 'story', message })) });
        data.story = parsed.data as object;
      }
    }

    if (input.experience !== undefined) {
      const tplExp = current.templateVersion.experience as Experience3D | null;
      if (input.experience === null || !tplExp) {
        data.experience = null;
      } else {
        const parsed = experienceSchema.safeParse(input.experience);
        if (!parsed.success) throw new UnprocessableEntityException({ message: 'Cấu hình 3D không hợp lệ', issues: formatZodIssues(parsed.error) });
        assertExperienceEdits(tplExp, parsed.data);
        data.experience = parsed.data as object;
      }
    }

    // Images may only come from the user's own uploads or the platform library.
    const story = (data.story === undefined ? current.story : data.story) as StoryDocument | null;
    await this.assertAssets(userId, document, story);

    const nextRevision = current.revision + 1;
    const result = await this.db.$transaction(async (tx) => {
      const { count } = await tx.design.updateMany({
        where: { id, revision: current.revision },
        data: { ...(data as object), revision: nextRevision },
      });
      if (count === 0) return null;
      const last = await tx.designRevision.findFirst({ where: { designId: id }, orderBy: { revision: 'desc' }, select: { createdAt: true } });
      if (input.checkpoint || !last || Date.now() - last.createdAt.getTime() > REVISION_INTERVAL_MS) {
        await tx.designRevision.create({
          data: {
            designId: id,
            revision: nextRevision,
            document: document as object,
            story: (story as object | null) ?? undefined,
            experience: ((data.experience === undefined ? current.experience : data.experience) as object | null) ?? undefined,
            isAutosave: !input.checkpoint,
            label: input.checkpoint,
          },
        });
      }
      return tx.design.findUniqueOrThrow({ where: { id }, select: { id: true, revision: true, title: true, updatedAt: true } });
    });
    if (!result) throw new ConflictException({ message: 'Thiết kế vừa được thay đổi ở một cửa sổ khác. Hãy tải lại để xem bản mới nhất.' });
    return result;
  }

  async duplicate(userId: string, id: string) {
    const d = await this.db.design.findUnique({ where: { id }, select: { userId: true, templateId: true, templateVersionId: true, kind: true, title: true, document: true, story: true, experience: true } });
    if (!d || d.userId !== userId) throw new NotFoundException('Không tìm thấy thiết kế');
    return this.db.design.create({
      data: { userId, templateId: d.templateId, templateVersionId: d.templateVersionId, kind: d.kind, title: `${d.title} (bản sao)`.slice(0, 120), document: d.document as object, story: (d.story as object | null) ?? undefined, experience: (d.experience as object | null) ?? undefined },
      select: { id: true },
    });
  }

  async setStatus(userId: string, id: string, status: 'DRAFT' | 'FINAL' | 'ARCHIVED') {
    const { count } = await this.db.design.updateMany({ where: { id, userId }, data: { status } });
    if (!count) throw new NotFoundException('Không tìm thấy thiết kế');
    return { id, status };
  }

  async revisions(userId: string, id: string) {
    await this.ownOrThrow(userId, id);
    return this.db.designRevision.findMany({ where: { designId: id }, orderBy: { revision: 'desc' }, take: 50, select: { id: true, revision: true, label: true, isAutosave: true, createdAt: true } });
  }

  /** Restores a revision as a new save (history is never rewritten). */
  async restore(userId: string, id: string, revisionId: string) {
    const d = await this.ownOrThrow(userId, id);
    const rev = await this.db.designRevision.findFirst({ where: { id: revisionId, designId: id } });
    if (!rev) throw new NotFoundException('Không tìm thấy phiên bản');
    return this.save(userId, id, { revision: d.revision, document: rev.document, story: rev.story ?? null, experience: rev.experience ?? null, checkpoint: `Khôi phục bản ${rev.revision}` });
  }

  private async ownOrThrow(userId: string, id: string) {
    const d = await this.db.design.findUnique({ where: { id }, select: { userId: true, revision: true } });
    if (!d || d.userId !== userId) throw new NotFoundException('Không tìm thấy thiết kế');
    return d;
  }

  private async assertAssets(userId: string, doc: DesignDocument, story: StoryDocument | null) {
    const ids = [...collectAssetIds(doc, story)];
    if (!ids.length) return;
    const ok = await this.db.asset.count({ where: { id: { in: ids }, deletedAt: null, OR: [{ ownerId: userId }, { scope: 'SYSTEM' }] } });
    if (ok !== ids.length) throw new ForbiddenException('Thiết kế dùng ảnh không thuộc về bạn');
  }

  /** assetId → URL for every uploaded image the documents reference. */
  async assetMap(userId: string, docs: (DesignDocument | null)[], story: StoryDocument | null = null): Promise<Record<string, string>> {
    const ids = new Set<string>();
    for (const d of docs) if (d) for (const id of collectAssetIds(d, null)) ids.add(id);
    if (story) for (const id of collectAssetIds(null, story)) ids.add(id);
    if (!ids.size) return {};
    const rows = await this.db.asset.findMany({ where: { id: { in: [...ids] }, deletedAt: null, OR: [{ ownerId: userId }, { scope: 'SYSTEM' }] }, select: { id: true, url: true } });
    return Object.fromEntries(rows.map((r) => [r.id, r.url]));
  }
}

/** Ornaments (`orn:`) are built in; every other id points at an Asset row. */
export function collectAssetIds(doc: DesignDocument | null, story: StoryDocument | null): Set<string> {
  const out = new Set<string>();
  const add = (id: string | null | undefined) => id && !id.startsWith('orn:') && out.add(id);
  if (doc) {
    for (const { layer } of eachLayer(doc)) {
      if (layer.type === 'image') add(layer.assetId);
      if (layer.type === 'decor') add(layer.assetId);
    }
    for (const p of doc.pages) if (p.background.type === 'image') add(p.background.assetId);
  }
  if (story) {
    const walk = (v: unknown): void => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') {
        for (const [k, val] of Object.entries(v)) {
          if (k === 'assetId' || k === 'posterAssetId') add(val as string | null);
          else walk(val);
        }
      }
    };
    walk(story.scenes);
    if (story.music) add(story.music.assetId);
  }
  return out;
}

function firstPage(doc: DesignDocument): DesignDocument {
  return { ...doc, pages: doc.pages.slice(0, 1) };
}

function pick(map: Record<string, string>, doc: DesignDocument) {
  const ids = collectAssetIds(doc, null);
  return Object.fromEntries(Object.entries(map).filter(([k]) => ids.has(k)));
}

/** Customers may recolour the envelope and seal; the rest of the 3D scene is the designer's. */
function assertExperienceEdits(tpl: Experience3D, exp: Experience3D) {
  const strip = (e: Experience3D) => ({ ...e, envelope: e.envelope ? { ...e.envelope, color: '', seal: { ...e.envelope.seal, color: '', type: '' } } : undefined });
  if (!deepEqual(strip(tpl), strip(exp))) throw new UnprocessableEntityException({ message: 'Chỉ có thể đổi màu phong bì và dấu niêm phong' });
}
