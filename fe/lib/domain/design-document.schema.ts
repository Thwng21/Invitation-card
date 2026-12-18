// GENERATED from be/src/templates/domain/design-document.schema.ts by be/scripts/sync-domain.mjs — do not edit.
import { z } from 'zod';
import {
  assetIdSchema,
  colorSchema,
  designTokensSchema,
  fieldSchema,
  fillSchema,
  nodeIdSchema,
} from './common.schema';

/**
 * DesignDocument — the card a customer customises and we print/export.
 *
 * Geometry is in millimetres on the trimmed page (origin top-left), so the same
 * document drives screen rendering, PNG/JPG export and print-ready PDF (with
 * bleed added around the trim box). Layers are a flat, ordered list (first =
 * bottom) with an optional `groupId`; a flat list keeps diffs, undo/redo and
 * lock enforcement simple.
 */
export const DESIGN_DOCUMENT_SCHEMA_VERSION = 1;

/* ─────────────── what a customer may change on a layer ─────────────── */

export const stylePolicySchema = z.object({
  /** 'any' = any active registry font, 'none' = locked, list = allowed families. */
  fonts: z.union([z.enum(['any', 'none']), z.array(z.string()).min(1)]).default('none'),
  /** 'palette' = only token refs or colours present in the palette. */
  colors: z.enum(['any', 'palette', 'none']).default('none'),
  fontSize: z
    .object({ min: z.number().positive(), max: z.number().positive() })
    .refine((r) => r.min <= r.max, 'min must be ≤ max')
    .optional(),
  /** letterSpacing + lineHeight */
  spacing: z.boolean().default(false),
  /** textAlign + textTransform */
  alignment: z.boolean().default(false),
});
export type StylePolicy = z.infer<typeof stylePolicySchema>;

/**
 * Everything is locked unless the designer opts in. This is how a template
 * preserves its artistic composition while still being customisable.
 */
export const layerEditPolicySchema = z.object({
  content: z.boolean().default(false), // text, image asset & crop
  position: z.boolean().default(false),
  size: z.boolean().default(false),
  rotation: z.boolean().default(false),
  opacity: z.boolean().default(false),
  visibility: z.boolean().default(false),
  remove: z.boolean().default(false),
  style: stylePolicySchema.optional(),
});
export type LayerEditPolicy = z.infer<typeof layerEditPolicySchema>;

/* ─────────────── layers ─────────────── */

const layerBase = {
  id: nodeIdSchema,
  name: z.string().max(80).optional(),
  groupId: nodeIdSchema.optional(),
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  rotation: z.number().min(-360).max(360).default(0),
  opacity: z.number().min(0).max(1).default(1),
  visible: z.boolean().default(true),
  blendMode: z.enum(['normal', 'multiply', 'screen', 'overlay', 'soft-light', 'darken', 'lighten']).default('normal'),
  editable: layerEditPolicySchema.default({
    content: false,
    position: false,
    size: false,
    rotation: false,
    opacity: false,
    visibility: false,
    remove: false,
  }),
  /** `template` layers come from the designer; `user` layers were added in the editor. */
  origin: z.enum(['template', 'user']).default('template'),
};

export const textStyleSchema = z.object({
  /** Either a font token key (`display`) or an explicit family. */
  fontToken: z.string().optional(),
  fontFamily: z.string().optional(),
  fontWeight: z.number().int().min(100).max(900).optional(),
  fontStyle: z.enum(['normal', 'italic']).optional(),
  fontSize: z.number().positive().max(400), // pt
  lineHeight: z.number().positive().max(5).default(1.2),
  letterSpacing: z.number().min(-0.5).max(2).default(0), // em
  color: colorSchema,
  textAlign: z.enum(['left', 'center', 'right', 'justify']).default('center'),
  textTransform: z.enum(['none', 'uppercase', 'lowercase', 'capitalize']).default('none'),
  /** OpenType features: ligatures, swashes, old-style figures … */
  fontFeatures: z.array(z.string().regex(/^[a-z0-9]{4}$/)).max(12).default([]),
});
export type TextStyle = z.infer<typeof textStyleSchema>;

export const textLayerSchema = z.object({
  ...layerBase,
  type: z.literal('text'),
  text: z.string().max(4000),
  /** Bind to a semantic field: the layer shows the field value. */
  fieldKey: nodeIdSchema.optional(),
  style: textStyleSchema,
  autoFit: z.enum(['none', 'shrink']).default('shrink'),
  maxLines: z.number().int().positive().optional(),
  /** Text on a path (arched names, circular monograms). */
  path: z.object({ type: z.enum(['arc', 'circle']), radius: z.number().positive() }).optional(),
});

export const imageCropSchema = z.object({
  /** Image centre within the frame, 0..1 of the frame box. */
  offsetX: z.number().default(0.5),
  offsetY: z.number().default(0.5),
  /** 1 = cover-fit; >1 zooms in. */
  scale: z.number().min(1).max(10).default(1),
  rotation: z.number().min(-180).max(180).default(0),
  flipX: z.boolean().default(false),
});

export const imageMaskSchema = z.discriminatedUnion('shape', [
  z.object({ shape: z.literal('rect'), radius: z.number().min(0).default(0) }),
  z.object({ shape: z.literal('ellipse') }),
  z.object({ shape: z.literal('arch') }),
  z.object({ shape: z.literal('svg'), assetId: assetIdSchema }),
]);

/** A photo slot. `assetId` null renders the placeholder. */
export const imageLayerSchema = z.object({
  ...layerBase,
  type: z.literal('image'),
  assetId: assetIdSchema.nullable(),
  placeholder: z.string().max(120).optional(),
  crop: imageCropSchema.default({ offsetX: 0.5, offsetY: 0.5, scale: 1, rotation: 0, flipX: false }),
  mask: imageMaskSchema.default({ shape: 'rect', radius: 0 }),
  /** Decorative frame drawn over the photo (DecorElement asset). */
  frameAssetId: assetIdSchema.optional(),
  filter: z.enum(['none', 'mono', 'warm', 'film', 'sepia', 'duotone']).default('none'),
  /** Minimum source resolution so print stays sharp (pixels on the long edge). */
  minSourcePx: z.number().int().positive().optional(),
});

export const shapeLayerSchema = z.object({
  ...layerBase,
  type: z.literal('shape'),
  shape: z.enum(['rect', 'ellipse', 'line', 'polygon']),
  fill: fillSchema,
  stroke: z.object({ color: colorSchema, width: z.number().min(0) }).optional(),
  cornerRadius: z.number().min(0).default(0),
  sides: z.number().int().min(3).max(24).optional(),
});

/** SVG/PNG ornament or illustration; SVGs may be recoloured through tokens. */
export const decorLayerSchema = z.object({
  ...layerBase,
  type: z.literal('decor'),
  assetId: assetIdSchema,
  /** Map from colour slot in the SVG to a colour, e.g. {"ink": "token:gold"}. */
  recolor: z.record(z.string(), colorSchema).optional(),
  /** Print finishing on this layer (foil, emboss, spot UV) — drives print + 3D. */
  finish: z.enum(['none', 'gold-foil', 'silver-foil', 'rose-foil', 'emboss', 'deboss', 'spot-uv']).default('none'),
});

export const groupLayerSchema = z.object({
  ...layerBase,
  type: z.literal('group'),
});

export const layerSchema = z.discriminatedUnion('type', [
  textLayerSchema,
  imageLayerSchema,
  shapeLayerSchema,
  decorLayerSchema,
  groupLayerSchema,
]);
export type Layer = z.infer<typeof layerSchema>;
export type LayerType = Layer['type'];

/* ─────────────── pages & document ─────────────── */

export const pageSchema = z.object({
  id: nodeIdSchema,
  name: z.string().max(60),
  role: z.enum(['front', 'back', 'inside-left', 'inside-right', 'envelope-liner', 'insert', 'custom']),
  background: fillSchema,
  layers: z.array(layerSchema).max(300),
});
export type Page = z.infer<typeof pageSchema>;

export const canvasSchema = z.object({
  unit: z.literal('mm'),
  width: z.number().positive().max(1000),
  height: z.number().positive().max(1000),
  bleed: z.number().min(0).max(10).default(3),
  safeMargin: z.number().min(0).max(30).default(5),
  fold: z.enum(['none', 'half-vertical', 'half-horizontal', 'tri-fold', 'gate-fold']).default('none'),
  /** Minimum effective DPI required at export for print. */
  printDpi: z.number().int().min(150).max(1200).default(300),
});

export const documentEditPolicySchema = z.object({
  /** Allow users to add stickers / photos / text beyond the template's layers. */
  addLayers: z.array(z.enum(['text', 'image', 'decor', 'shape'])).default([]),
  maxUserLayers: z.number().int().min(0).max(100).default(0),
  backgrounds: z.boolean().default(false),
  /** Change token colours (or choose one of `tokens.palettes`). */
  palette: z.enum(['none', 'curated', 'free']).default('curated'),
  /** Change font tokens. */
  typography: z.enum(['none', 'curated', 'free']).default('none'),
  curatedFonts: z.array(z.string()).default([]),
});

export const designDocumentSchema = z
  .object({
    schemaVersion: z.literal(DESIGN_DOCUMENT_SCHEMA_VERSION),
    kind: z.literal('card'),
    canvas: canvasSchema,
    tokens: designTokensSchema,
    fields: z.array(fieldSchema).max(60).default([]),
    pages: z.array(pageSchema).min(1).max(12),
    editable: documentEditPolicySchema.default({
      addLayers: [],
      maxUserLayers: 0,
      backgrounds: false,
      palette: 'curated',
      typography: 'none',
      curatedFonts: [],
    }),
  })
  .superRefine((doc, ctx) => {
    const pageIds = new Set<string>();
    const layerIds = new Set<string>();
    const fieldKeys = new Set(doc.fields.map((f) => f.key));

    doc.pages.forEach((page, p) => {
      if (pageIds.has(page.id)) {
        ctx.addIssue({ code: 'custom', path: ['pages', p, 'id'], message: `duplicate page id "${page.id}"` });
      }
      pageIds.add(page.id);

      const groupsOnPage = new Set(page.layers.filter((l) => l.type === 'group').map((l) => l.id));
      page.layers.forEach((layer, l) => {
        const path = ['pages', p, 'layers', l];
        if (layerIds.has(layer.id)) {
          ctx.addIssue({ code: 'custom', path: [...path, 'id'], message: `duplicate layer id "${layer.id}"` });
        }
        layerIds.add(layer.id);
        if (layer.groupId && !groupsOnPage.has(layer.groupId)) {
          ctx.addIssue({ code: 'custom', path: [...path, 'groupId'], message: `unknown group "${layer.groupId}"` });
        }
        if (layer.type === 'text') {
          if (layer.fieldKey && !fieldKeys.has(layer.fieldKey)) {
            ctx.addIssue({ code: 'custom', path: [...path, 'fieldKey'], message: `unknown field "${layer.fieldKey}"` });
          }
          if (layer.style.fontToken && !(layer.style.fontToken in doc.tokens.fonts)) {
            ctx.addIssue({
              code: 'custom',
              path: [...path, 'style', 'fontToken'],
              message: `unknown font token "${layer.style.fontToken}"`,
            });
          }
          if (!layer.style.fontToken && !layer.style.fontFamily) {
            ctx.addIssue({ code: 'custom', path: [...path, 'style'], message: 'fontToken or fontFamily is required' });
          }
        }
      });
    });

    // Every token colour reference anywhere in the document must resolve.
    const known = new Set(Object.keys(doc.tokens.colors));
    for (const ref of collectTokenRefs(doc)) {
      if (!known.has(ref)) {
        ctx.addIssue({ code: 'custom', path: ['tokens', 'colors'], message: `unknown colour token "${ref}"` });
      }
    }
  });

export type DesignDocument = z.infer<typeof designDocumentSchema>;
export type DesignDocumentInput = z.input<typeof designDocumentSchema>;

function collectTokenRefs(value: unknown, out = new Set<string>()): Set<string> {
  if (typeof value === 'string') {
    if (value.startsWith('token:')) out.add(value.slice(6));
  } else if (Array.isArray(value)) {
    for (const v of value) collectTokenRefs(v, out);
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (k !== 'tokens') collectTokenRefs(v, out);
    }
  }
  return out;
}

/** Iterate every layer with its page, in render order. */
export function* eachLayer(doc: DesignDocument): Generator<{ page: Page; layer: Layer; index: number }> {
  for (const page of doc.pages) {
    let index = 0;
    for (const layer of page.layers) yield { page, layer, index: index++ };
  }
}
