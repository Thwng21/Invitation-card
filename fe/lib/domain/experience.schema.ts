// GENERATED from be/src/templates/domain/experience.schema.ts by be/scripts/sync-domain.mjs — do not edit.
import { z } from 'zod';
import { assetIdSchema, nodeIdSchema } from './common.schema';

/**
 * Experience3D — how an invitation is presented as a physical object in the
 * React Three Fiber viewer (product page preview, envelope opening scene).
 *
 * The printed faces are the DesignDocument pages rendered to textures, so the
 * 3D object always matches what will be printed. Paper parameters map to a
 * physically based material; `paper.stockCode` links to a PrintOption so the
 * preview reflects the stock the customer selected.
 */
export const EXPERIENCE_SCHEMA_VERSION = 1;

const vec3 = z.tuple([z.number(), z.number(), z.number()]);
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const paperSchema = z.object({
  stockCode: z.string().optional(),
  thicknessMm: z.number().min(0.1).max(3).default(0.45),
  color: hex.default('#f7f3ea'),
  roughness: z.number().min(0).max(1).default(0.85),
  sheen: z.number().min(0).max(1).default(0.1),
  /** Normal/roughness maps for cotton, linen, handmade, kraft … */
  textureAssetId: assetIdSchema.optional(),
  edge: z.enum(['straight', 'deckled', 'rounded', 'gilded']).default('straight'),
  edgeColor: hex.optional(), // painted/gilded edges
});

export const envelopeSchema = z.object({
  color: hex,
  paper: paperSchema.partial().default({}),
  flap: z.enum(['pointed', 'straight', 'curved', 'deep-v']).default('pointed'),
  /** DesignDocument page with role "envelope-liner". */
  linerPageId: nodeIdSchema.optional(),
  seal: z
    .object({
      type: z.enum(['none', 'wax', 'sticker', 'ribbon', 'string-tie']),
      color: hex.default('#7a1f2b'),
      emblemAssetId: assetIdSchema.optional(),
    })
    .default({ type: 'wax', color: '#7a1f2b' }),
  /** Printed recipient name on the front, personalised per guest. */
  addressing: z.enum(['none', 'guest-name', 'guest-salutation']).default('guest-salutation'),
});

export const experienceSchema = z.object({
  schemaVersion: z.literal(EXPERIENCE_SCHEMA_VERSION),
  format: z.enum(['flat-card', 'folded-card', 'gate-fold', 'booklet', 'layered-stack', 'envelope-card']),
  paper: paperSchema.default({ thicknessMm: 0.45, color: '#f7f3ea', roughness: 0.85, sheen: 0.1, edge: 'straight' }),
  envelope: envelopeSchema.optional(),
  /** layered-stack: page order and separation between sheets (mm). */
  layers: z.array(z.object({ pageId: nodeIdSchema, offsetMm: z.number().min(0).max(40), rotationDeg: z.number().min(-15).max(15).default(0) })).max(6).default([]),
  lighting: z.enum(['studio-soft', 'morning-window', 'golden-hour', 'gallery', 'candlelight', 'moonlit']).default('studio-soft'),
  surface: z.enum(['none', 'linen', 'marble', 'walnut', 'velvet', 'paper']).default('linen'),
  camera: z
    .object({ fov: z.number().min(15).max(75).default(35), distance: z.number().min(0.2).max(5).default(1.1), orbit: z.boolean().default(true) })
    .default({ fov: 35, distance: 1.1, orbit: true }),
  /** Physical decor placed around the card (glTF): flowers, ribbons, rings. */
  props: z
    .array(
      z.object({
        assetId: assetIdSchema,
        position: vec3,
        rotation: vec3.default([0, 0, 0]),
        scale: z.number().positive().max(10).default(1),
        castShadow: z.boolean().default(true),
      }),
    )
    .max(12)
    .default([]),
  interaction: z
    .object({
      open: z.enum(['tap', 'drag', 'scroll', 'auto']).default('tap'),
      idleMotion: z.boolean().default(true),
    })
    .default({ open: 'tap', idleMotion: true }),
  /**
   * Procedural 3D world behind the scrolling invitation: real-time ornaments
   * (satin ribbons, sculpted flowers, lanterns …) that drift with scroll, plus
   * a particle layer. Every value is generated in WebGL — no image sprites —
   * so each template can have its own motif, colours and motion.
   */
  ambient: z
    .object({
      motif: z.enum(['satin-ribbon', 'floral', 'lanterns', 'balloons', 'starlight', 'winter', 'confetti', 'minimal']),
      flower: z.enum(['none', 'calla', 'rose', 'peony', 'lotus', 'blossom']).default('none'),
      flowerColor: hex.default('#f4efe2'),
      flowerAccent: hex.default('#e8c65a'),
      stemColor: hex.default('#6e8a3a'),
      ribbonColor: hex.optional(),
      /** Extra hues for lanterns, balloons, confetti. */
      palette: z.array(hex).max(6).default([]),
      particles: z.enum(['none', 'petals', 'confetti', 'snow', 'sparkles', 'fireflies']).default('petals'),
      particleColors: z.array(hex).max(5).default(['#ffffff']),
      density: z.number().min(0).max(1).default(0.5),
      /** Page background: top and bottom of a soft vertical gradient. */
      sky: z.tuple([hex, hex]).default(['#fbfaf6', '#eef0e4']),
    })
    .optional(),
  /** Used when WebGL is unavailable, the device is low-powered or reduced motion is on. */
  fallback: z.enum(['video', 'image-sequence', 'static-image', 'css-3d']).default('css-3d'),
  fallbackAssetId: assetIdSchema.optional(),
});

export type Experience3D = z.infer<typeof experienceSchema>;
export type Experience3DInput = z.input<typeof experienceSchema>;
