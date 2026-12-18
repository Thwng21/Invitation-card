import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../core/prisma/prisma.service.js';
import type { ListTemplatesQuery } from './catalog.schemas.js';
import { templateCardSelect, toTemplateCard } from './template-card.mapper.js';

@Injectable()
export class CatalogService {
  constructor(private readonly db: PrismaService) {}

  async listCategories() {
    const [categories, counts] = await Promise.all([
      this.db.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        select: { id: true, slug: true, name: true, nameEn: true, tagline: true, description: true, identity: true },
      }),
      this.db.template.groupBy({ by: ['categoryId'], where: { status: 'PUBLISHED' }, _count: { _all: true } }),
    ]);
    const byId = new Map(counts.map((c) => [c.categoryId, c._count._all]));
    return categories.map(({ id, ...c }) => ({ ...c, templateCount: byId.get(id) ?? 0 }));
  }

  async getCategory(slug: string) {
    const category = await this.db.category.findFirst({
      where: { slug, isActive: true },
      select: { slug: true, name: true, nameEn: true, tagline: true, description: true, identity: true, defaultStoryOutline: true },
    });
    if (!category) throw new NotFoundException('Không tìm thấy danh mục');
    return category;
  }

  async listTemplates(query: ListTemplatesQuery, userId?: string) {
    const where = this.buildWhere(query);
    const orderBy = this.buildOrder(query.sort);
    const [total, rows, styles] = await Promise.all([
      this.db.template.count({ where }),
      this.db.template.findMany({
        where,
        orderBy,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: templateCardSelect,
      }),
      this.styleFacets(query.category),
    ]);
    const favs = await this.favoriteIds(userId, rows.map((r) => r.id));
    return {
      items: rows.map((r) => toTemplateCard(r, favs)),
      page: query.page,
      limit: query.limit,
      total,
      pageCount: Math.max(1, Math.ceil(total / query.limit)),
      facets: { styles },
    };
  }

  async getTemplate(slug: string, userId?: string) {
    const t = await this.db.template.findFirst({
      where: { slug, status: 'PUBLISHED' },
      select: {
        ...templateCardSelect,
        artDirection: true,
        tags: true,
        publishedVersion: { select: { id: true, version: true, design: true, story: true, experience: true } },
        media: {
          orderBy: { sortOrder: 'asc' },
          select: { role: true, asset: { select: { url: true, width: true, height: true, altText: true } } },
        },
        products: {
          where: { isActive: true },
          orderBy: { type: 'asc' },
          select: {
            id: true,
            sku: true,
            type: true,
            name: true,
            basePrice: true,
            currency: true,
            minQuantity: true,
            digitalFeatures: true,
            priceTiers: { orderBy: { minQuantity: 'asc' }, select: { minQuantity: true, unitPrice: true } },
            allowedPrintOptions: {
              where: { printOption: { isActive: true } },
              orderBy: { printOption: { sortOrder: 'asc' } },
              select: {
                isDefault: true,
                printOption: {
                  select: { id: true, kind: true, code: true, name: true, description: true, attributes: true, unitSurcharge: true, setupFee: true, leadTimeDays: true },
                },
              },
            },
          },
        },
      },
    });
    if (!t) throw new NotFoundException('Không tìm thấy mẫu thiệp');

    const [related, favs] = await Promise.all([
      this.db.template.findMany({
        where: { status: 'PUBLISHED', category: { slug: t.category.slug }, id: { not: t.id } },
        orderBy: { popularity: 'desc' },
        take: 4,
        select: templateCardSelect,
      }),
      this.favoriteIds(userId, [t.id]),
    ]);

    const card = toTemplateCard({ ...t, media: t.media.filter((m) => m.role === 'cover') }, favs);
    return {
      ...card,
      preview: undefined,
      artDirection: t.artDirection,
      tags: t.tags,
      version: { id: t.publishedVersion!.id, number: t.publishedVersion!.version },
      design: t.publishedVersion!.design,
      story: t.publishedVersion!.story,
      experience: t.publishedVersion!.experience,
      gallery: t.media.filter((m) => m.role !== 'cover').map((m) => ({ role: m.role, ...m.asset })),
      products: t.products.map((p) => ({
        ...p,
        allowedPrintOptions: undefined,
        printOptions: p.allowedPrintOptions.map((o) => ({ ...o.printOption, isDefault: o.isDefault })),
      })),
      related: related.map((r) => toTemplateCard(r)),
    };
  }

  /* ───────── favourites ───────── */

  async listFavorites(userId: string) {
    const rows = await this.db.favorite.findMany({
      where: { userId, template: { status: 'PUBLISHED' } },
      orderBy: { createdAt: 'desc' },
      select: { template: { select: templateCardSelect } },
    });
    const ids = new Set(rows.map((r) => r.template.id));
    return rows.map((r) => toTemplateCard(r.template, ids));
  }

  async allFavoriteIds(userId: string): Promise<string[]> {
    const rows = await this.db.favorite.findMany({ where: { userId }, select: { templateId: true } });
    return rows.map((r) => r.templateId);
  }

  async addFavorite(userId: string, templateId: string) {
    const exists = await this.db.template.count({ where: { id: templateId, status: 'PUBLISHED' } });
    if (!exists) throw new NotFoundException('Không tìm thấy mẫu thiệp');
    // createMany + skipDuplicates makes the call idempotent and race-free.
    await this.db.$transaction(async (tx) => {
      const { count } = await tx.favorite.createMany({ data: [{ userId, templateId }], skipDuplicates: true });
      if (count) await tx.template.update({ where: { id: templateId }, data: { favoriteCount: { increment: 1 } } });
    });
    return { templateId, isFavorite: true };
  }

  async removeFavorite(userId: string, templateId: string) {
    await this.db.$transaction(async (tx) => {
      const { count } = await tx.favorite.deleteMany({ where: { userId, templateId } });
      if (count) await tx.template.update({ where: { id: templateId }, data: { favoriteCount: { decrement: 1 } } });
    });
    return { templateId, isFavorite: false };
  }

  /* ───────── helpers ───────── */

  async favoriteIds(userId: string | undefined, templateIds: string[]): Promise<Set<string>> {
    if (!userId || templateIds.length === 0) return new Set();
    const rows = await this.db.favorite.findMany({ where: { userId, templateId: { in: templateIds } }, select: { templateId: true } });
    return new Set(rows.map((r) => r.templateId));
  }

  private buildWhere(q: ListTemplatesQuery): Prisma.TemplateWhereInput {
    const and: Prisma.TemplateWhereInput[] = [{ status: 'PUBLISHED' }];
    if (q.category) and.push({ category: { slug: q.category } });
    if (q.collection) and.push({ collections: { some: { collection: { slug: q.collection, isPublished: true } } } });
    if (q.format === 'print') and.push({ supportsPrint: true });
    if (q.format === 'digital') and.push({ supportsDigital: true });
    if (q.format === 'story') and.push({ supportsStory: true });
    if (q.format === '3d') and.push({ supports3D: true });
    if (q.style) and.push({ styleTags: { has: q.style } });
    if (q.exclusive !== undefined) and.push({ isExclusive: q.exclusive });
    if (q.priceMin !== undefined) and.push({ priceFrom: { gte: q.priceMin } });
    if (q.priceMax !== undefined) and.push({ priceFrom: { lte: q.priceMax } });
    if (q.q) {
      const term = q.q;
      const lower = term.toLowerCase();
      and.push({
        OR: [
          { name: { contains: term, mode: 'insensitive' } },
          { description: { contains: term, mode: 'insensitive' } },
          { code: { contains: term, mode: 'insensitive' } },
          { tags: { has: lower } },
          { styleTags: { has: lower } },
          { category: { name: { contains: term, mode: 'insensitive' } } },
        ],
      });
    }
    return { AND: and };
  }

  private buildOrder(sort: ListTemplatesQuery['sort']): Prisma.TemplateOrderByWithRelationInput[] {
    switch (sort) {
      case 'newest':
        return [{ publishedAt: 'desc' }, { id: 'asc' }];
      case 'price-asc':
        return [{ priceFrom: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }];
      case 'price-desc':
        return [{ priceFrom: { sort: 'desc', nulls: 'last' } }, { id: 'asc' }];
      case 'favorites':
        return [{ favoriteCount: 'desc' }, { id: 'asc' }];
      default:
        return [{ popularity: 'desc' }, { publishedAt: 'desc' }, { id: 'asc' }];
    }
  }

  private async styleFacets(categorySlug?: string): Promise<{ value: string; count: number }[]> {
    const rows = await this.db.$queryRaw<{ value: string; count: bigint }[]>`
      SELECT s AS value, COUNT(*)::bigint AS count
      FROM "Template" t
      JOIN "Category" c ON c.id = t."categoryId"
      CROSS JOIN LATERAL unnest(t."styleTags") AS s
      WHERE t.status = 'PUBLISHED' ${categorySlug ? Prisma.sql`AND c.slug = ${categorySlug}` : Prisma.empty}
      GROUP BY s ORDER BY count DESC, s ASC LIMIT 24`;
    return rows.map((r) => ({ value: r.value, count: Number(r.count) }));
  }
}
