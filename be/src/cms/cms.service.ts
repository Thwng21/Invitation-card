import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../core/prisma/prisma.service.js';
import { templateCardSelect, toTemplateCard } from '../catalog/template-card.mapper.js';

/** Public editorial content: homepage aggregate, testimonials, blog. */
@Injectable()
export class CmsService {
  constructor(private readonly db: PrismaService) {}

  async home() {
    const [categories, counts, collections, trending, newest, testimonials, blocks, stats] = await Promise.all([
      this.db.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        select: { id: true, slug: true, name: true, nameEn: true, tagline: true, identity: true },
      }),
      this.db.template.groupBy({ by: ['categoryId'], where: { status: 'PUBLISHED' }, _count: { _all: true } }),
      this.db.collection.findMany({
        where: { isPublished: true, isFeatured: true },
        orderBy: { sortOrder: 'asc' },
        take: 4,
        select: {
          slug: true,
          title: true,
          subtitle: true,
          story: true,
          items: {
            where: { template: { status: 'PUBLISHED' } },
            orderBy: { sortOrder: 'asc' },
            take: 3,
            select: { template: { select: templateCardSelect } },
          },
        },
      }),
      this.db.template.findMany({
        where: { status: 'PUBLISHED' },
        orderBy: [{ popularity: 'desc' }, { publishedAt: 'desc' }],
        take: 8,
        select: templateCardSelect,
      }),
      this.db.template.findMany({
        where: { status: 'PUBLISHED', isExclusive: true },
        orderBy: { publishedAt: 'desc' },
        take: 4,
        select: templateCardSelect,
      }),
      this.db.testimonial.findMany({
        where: { isPublished: true },
        orderBy: { sortOrder: 'asc' },
        take: 6,
        select: { id: true, authorName: true, eventLabel: true, quote: true, rating: true },
      }),
      this.db.contentBlock.findMany({
        where: { page: 'home', isPublished: true },
        orderBy: { sortOrder: 'asc' },
        select: { key: true, type: true, content: true },
      }),
      this.db.template.count({ where: { status: 'PUBLISHED' } }),
    ]);

    const byId = new Map(counts.map((c) => [c.categoryId, c._count._all]));
    return {
      categories: categories.map(({ id, ...c }) => ({ ...c, templateCount: byId.get(id) ?? 0 })),
      collections: collections.map((c) => ({ ...c, items: c.items.map((i) => toTemplateCard(i.template)) })),
      trending: trending.map((t) => toTemplateCard(t)),
      exclusive: newest.map((t) => toTemplateCard(t)),
      testimonials,
      blocks: Object.fromEntries(blocks.map((b) => [b.key, { type: b.type, content: b.content }])),
      stats: { templates: stats, categories: categories.length },
    };
  }

  listPosts(limit = 12) {
    return this.db.blogPost.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { publishedAt: 'desc' },
      take: limit,
      select: { slug: true, title: true, excerpt: true, tags: true, publishedAt: true, cover: { select: { url: true, altText: true } } },
    });
  }

  async getPost(slug: string) {
    const post = await this.db.blogPost.findFirst({
      where: { slug, status: 'PUBLISHED' },
      select: {
        slug: true,
        title: true,
        excerpt: true,
        body: true,
        tags: true,
        publishedAt: true,
        cover: { select: { url: true, altText: true } },
        author: { select: { fullName: true } },
      },
    });
    if (!post) throw new NotFoundException('Không tìm thấy bài viết');
    return post;
  }
}
