import type { PrismaClient } from '../../generated/prisma/client.js';
import { designDocumentSchema } from '../domain/design-document.schema.js';
import { experienceSchema } from '../domain/experience.schema.js';
import { storyDocumentSchema } from '../domain/story-document.schema.js';
import { formatZodIssues } from '../domain/common.schema.js';
import { buildStory } from './story.js';
import { AMBIENT, defaultEnvelope } from './ambient.js';
import { COLLECTION_LIBRARY, TEMPLATE_LIBRARY, type TemplateSpec } from './templates.js';

/** Volume discounts applied to the per-card print price. */
const TIERS = [
  { min: 100, factor: 0.92 },
  { min: 200, factor: 0.85 },
  { min: 500, factor: 0.78 },
];

const roundVnd = (n: number) => Math.round(n / 500) * 500;

export function compileTemplate(spec: TemplateSpec, outline: string[]) {
  const parsed = designDocumentSchema.safeParse(spec.design);
  if (!parsed.success) throw new Error(`${spec.code} design: ${JSON.stringify(formatZodIssues(parsed.error))}`);
  const design = parsed.data;

  let story = null;
  if (spec.story) {
    const s = storyDocumentSchema.safeParse(buildStory(spec.design, outline, spec.story.copy, spec.story.look));
    if (!s.success) throw new Error(`${spec.code} story: ${JSON.stringify(formatZodIssues(s.error))}`);
    story = s.data;
  }

  let experience = null;
  // Every online (story) template gets a 3D world; templates without a
  // hand-tuned envelope get one derived from their own palette.
  const ambient = AMBIENT[spec.code];
  const base = spec.experience ?? (story || ambient ? defaultEnvelope(design.tokens.colors) : undefined);
  if (base) {
    const e = experienceSchema.safeParse({ ...base, ...(ambient ? { ambient } : {}) });
    if (!e.success) throw new Error(`${spec.code} experience: ${JSON.stringify(formatZodIssues(e.error))}`);
    experience = e.data;
  }
  return { design, story, experience };
}

/**
 * Publishes the platform's starter collection. Idempotent: content changes
 * create a new frozen version instead of mutating a published one, so
 * customers' existing designs keep pointing at the version they started from.
 */
export async function seedTemplateLibrary(db: PrismaClient) {
  const categories = new Map((await db.category.findMany({ select: { id: true, slug: true, defaultStoryOutline: true } })).map((c) => [c.slug, c]));
  const options = await db.printOption.findMany({ where: { isActive: true }, select: { id: true, code: true, kind: true } });
  let created = 0;
  let versioned = 0;

  for (const spec of TEMPLATE_LIBRARY) {
    const category = categories.get(spec.category);
    if (!category) throw new Error(`unknown category ${spec.category}`);
    const { design, story, experience } = compileTemplate(spec, (category.defaultStoryOutline as string[] | null) ?? []);

    const meta = {
      slug: spec.slug,
      name: spec.name,
      categoryId: category.id,
      status: 'PUBLISHED' as const,
      artDirection: spec.artDirection,
      description: spec.description,
      tags: spec.tags,
      styleTags: spec.styleTags,
      supportsPrint: spec.formats.print,
      supportsDigital: spec.formats.digital,
      supportsStory: spec.formats.story && Boolean(story),
      supports3D: spec.formats.threeD && Boolean(experience),
      isExclusive: spec.exclusive ?? false,
      priceFrom: spec.price.digital ?? spec.price.print!.unit,
    };
    const existing = await db.template.findUnique({ where: { code: spec.code }, select: { id: true, publishedAt: true } });
    const template = existing
      ? await db.template.update({ where: { id: existing.id }, data: meta })
      : await db.template.create({ data: { code: spec.code, ...meta, popularity: spec.popularity, publishedAt: new Date() } });
    if (!existing) created++;

    const latest = await db.templateVersion.findFirst({ where: { templateId: template.id }, orderBy: { version: 'desc' } });
    const same = latest && JSON.stringify([latest.design, latest.story, latest.experience]) === JSON.stringify([design, story, experience]);
    let versionId = latest?.id;
    if (!same) {
      const v = await db.templateVersion.create({
        data: {
          templateId: template.id,
          version: (latest?.version ?? 0) + 1,
          design: design as object,
          story: (story as object | null) ?? undefined,
          experience: (experience as object | null) ?? undefined,
          schemaVersion: design.schemaVersion,
          changelog: latest ? 'Cập nhật thiết kế' : 'Phát hành',
          frozenAt: new Date(),
        },
      });
      versionId = v.id;
      if (latest) versioned++;
    }
    await db.template.update({ where: { id: template.id }, data: { publishedVersionId: versionId } });

    if (spec.price.digital != null && spec.formats.digital) {
      const data = {
        name: `${spec.name} — Thiệp online`,
        basePrice: spec.price.digital,
        minQuantity: 1,
        isActive: true,
        digitalFeatures: { personalizedLinks: true, rsvp: true, analytics: true, story: meta.supportsStory, threeD: meta.supports3D, guestLimit: 500 },
      };
      await db.product.upsert({ where: { templateId_type: { templateId: template.id, type: 'DIGITAL' } }, create: { templateId: template.id, type: 'DIGITAL', sku: `${spec.code}-D`, ...data }, update: data });
    }

    if (spec.price.print && spec.formats.print) {
      const { unit, min } = spec.price.print;
      const data = { name: `${spec.name} — Thiệp in`, basePrice: unit, minQuantity: min, isActive: true };
      const product = await db.product.upsert({ where: { templateId_type: { templateId: template.id, type: 'PHYSICAL' } }, create: { templateId: template.id, type: 'PHYSICAL', sku: `${spec.code}-P`, ...data }, update: data });
      const tiers = [{ minQuantity: min, unitPrice: unit }, ...TIERS.filter((t) => t.min > min).map((t) => ({ minQuantity: t.min, unitPrice: roundVnd(unit * t.factor) }))];
      await db.priceTier.deleteMany({ where: { productId: product.id } });
      await db.priceTier.createMany({ data: tiers.map((t) => ({ productId: product.id, ...t })) });

      const sizeCode = sizeOption(design.canvas.width, design.canvas.height);
      const defaults = new Set(['paper-smooth-matte', 'thick-single', 'method-digital', 'env-classic', sizeCode, ...(spec.defaultFinish ?? [])]);
      // Only the size that matches the artwork; every other option applies to any design.
      const allowed = options.filter((o) => o.kind !== 'SIZE' || o.code === sizeCode);
      await db.productPrintOption.deleteMany({ where: { productId: product.id } });
      await db.productPrintOption.createMany({ data: allowed.map((o) => ({ productId: product.id, printOptionId: o.id, isDefault: defaults.has(o.code) })) });
    }
  }

  for (const [i, c] of COLLECTION_LIBRARY.entries()) {
    const data = { title: c.title, subtitle: c.subtitle, story: c.story, isFeatured: true, isPublished: true, sortOrder: i };
    const col = await db.collection.upsert({ where: { slug: c.slug }, create: { slug: c.slug, ...data }, update: data });
    const templates = await db.template.findMany({ where: { slug: { in: c.items } }, select: { id: true, slug: true } });
    await db.collectionTemplate.deleteMany({ where: { collectionId: col.id } });
    await db.collectionTemplate.createMany({ data: templates.map((t) => ({ collectionId: col.id, templateId: t.id, sortOrder: c.items.indexOf(t.slug) })) });
  }

  return { total: TEMPLATE_LIBRARY.length, created, versioned, collections: COLLECTION_LIBRARY.length };
}

function sizeOption(w: number, h: number): string {
  const [a, b] = [Math.min(w, h), Math.max(w, h)];
  if (a === 105 && b === 148) return 'size-a6';
  if (a === 127 && b === 178) return 'size-5x7';
  if (a === 140 && b === 140) return 'size-square';
  return 'size-a6';
}
