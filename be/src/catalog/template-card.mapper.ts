import type { Prisma } from '../generated/prisma/client.js';

/** Fields loaded for any template card (listing, home rails, related). */
export const templateCardSelect = {
  id: true,
  slug: true,
  code: true,
  name: true,
  description: true,
  styleTags: true,
  supportsPrint: true,
  supportsDigital: true,
  supportsStory: true,
  supports3D: true,
  isExclusive: true,
  priceFrom: true,
  favoriteCount: true,
  publishedAt: true,
  category: { select: { slug: true, name: true } },
  publishedVersion: { select: { design: true, experience: true } },
  media: { where: { role: 'cover' }, take: 1, orderBy: { sortOrder: 'asc' }, select: { asset: { select: { url: true, width: true, height: true, altText: true } } } },
} satisfies Prisma.TemplateSelect;

type CardRow = Prisma.TemplateGetPayload<{ select: typeof templateCardSelect }>;

export type TemplateCard = ReturnType<typeof toTemplateCard>;

/**
 * Cards carry a *preview document*: the published design trimmed to its first
 * page. The front end renders it with the same renderer as the editor, so the
 * card is the real design, not a separately maintained screenshot.
 */
export function toTemplateCard(t: CardRow, favoriteIds?: Set<string>) {
  const design = t.publishedVersion?.design as { pages?: unknown[] } | null | undefined;
  const preview = design && Array.isArray(design.pages) ? { ...design, pages: design.pages.slice(0, 1) } : null;
  const cover = t.media[0]?.asset ?? null;
  return {
    id: t.id,
    slug: t.slug,
    code: t.code,
    name: t.name,
    description: t.description,
    category: t.category,
    styleTags: t.styleTags,
    formats: {
      print: t.supportsPrint,
      digital: t.supportsDigital,
      story: t.supportsStory,
      threeD: t.supports3D,
    },
    isExclusive: t.isExclusive,
    priceFrom: t.priceFrom,
    favoriteCount: t.favoriteCount,
    isFavorite: favoriteIds ? favoriteIds.has(t.id) : false,
    publishedAt: t.publishedAt,
    cover,
    preview,
    envelope: (t.publishedVersion?.experience as { envelope?: unknown } | null)?.envelope ?? null,
  };
}
