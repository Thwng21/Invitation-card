// GENERATED from be/src/templates/domain/common.schema.ts by be/scripts/sync-domain.mjs — do not edit.
import { z } from 'zod';

/**
 * Building blocks shared by the three template documents
 * (DesignDocument, StoryDocument, Experience3D).
 *
 * These documents are stored as JSON in TemplateVersion / Design / Invitation
 * and are the contract between the admin template studio, the customer editor,
 * the story renderer, the 3D viewer and the export pipeline.
 */

/** Stable, URL-safe identifier for pages, layers, scenes, blocks and fields. */
export const nodeIdSchema = z
  .string()
  .regex(/^[a-z0-9][a-z0-9_-]{0,63}$/, 'ids are lowercase a-z, 0-9, "-" or "_"');

/** A reference to a row in the Asset table (cuid). */
export const assetIdSchema = z.string().min(1).max(64);

const hexColor = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const tokenRef = /^token:[a-z][a-zA-Z0-9-]{0,31}$/;

/**
 * A colour is either a literal hex value or a reference to a palette token
 * (`token:primary`). Templates should reference tokens wherever a colour is
 * part of the palette, so a palette swap recolours the design coherently
 * without the user touching individual layers.
 */
export const colorSchema = z
  .string()
  .refine((v) => hexColor.test(v) || tokenRef.test(v), 'expected #hex or token:name');
export type Color = z.infer<typeof colorSchema>;

export function isTokenRef(color: string): boolean {
  return tokenRef.test(color);
}

export function tokenName(color: string): string | null {
  return isTokenRef(color) ? color.slice('token:'.length) : null;
}

export const gradientStopSchema = z.object({
  offset: z.number().min(0).max(1),
  color: colorSchema,
});

export const fillSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('none') }),
  z.object({ type: z.literal('solid'), color: colorSchema }),
  z.object({
    type: z.literal('linear-gradient'),
    angle: z.number().min(0).max(360),
    stops: z.array(gradientStopSchema).min(2).max(8),
  }),
  z.object({
    type: z.literal('radial-gradient'),
    center: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]),
    stops: z.array(gradientStopSchema).min(2).max(8),
  }),
  z.object({
    type: z.literal('image'),
    assetId: assetIdSchema,
    fit: z.enum(['cover', 'contain', 'tile']).default('cover'),
    opacity: z.number().min(0).max(1).default(1),
    /** Optional colour multiplied over the image (paper tint, duotone). */
    tint: colorSchema.optional(),
  }),
]);
export type Fill = z.infer<typeof fillSchema>;

export const fontRefSchema = z.object({
  family: z.string().min(1).max(80),
  weight: z.number().int().min(100).max(900).default(400),
  style: z.enum(['normal', 'italic']).default('normal'),
});
export type FontRef = z.infer<typeof fontRefSchema>;

const tokenKey = z.string().regex(/^[a-z][a-zA-Z0-9-]{0,31}$/);

/**
 * The template's visual system. Every template owns its own tokens — this is
 * what gives each design its distinct identity (palette, type pairing,
 * texture), rather than a shared theme with swapped colours.
 */
export const designTokensSchema = z.object({
  colors: z.record(tokenKey, z.string().regex(hexColor)),
  fonts: z.record(tokenKey, fontRefSchema),
  /** Alternative palettes curated by the designer; users may pick one. */
  palettes: z
    .array(
      z.object({
        id: nodeIdSchema,
        name: z.string().max(60),
        colors: z.record(tokenKey, z.string().regex(hexColor)),
      }),
    )
    .max(12)
    .default([]),
});
export type DesignTokens = z.infer<typeof designTokensSchema>;

/** Semantic data fields (bride name, event date …) shared by card and story. */
export const fieldSchema = z.object({
  key: nodeIdSchema,
  label: z.string().min(1).max(80),
  type: z.enum(['text', 'longtext', 'name', 'date', 'time', 'datetime', 'address', 'phone', 'url']),
  required: z.boolean().default(false),
  maxLength: z.number().int().positive().max(2000).optional(),
  /** Value pre-filled by the template (sample copy). */
  defaultValue: z.string().max(2000).optional(),
  /** Filled from the guest record at view time, e.g. `guest.salutation`. */
  personalization: z.enum(['guest.fullName', 'guest.salutation', 'guest.group']).optional(),
});
export type Field = z.infer<typeof fieldSchema>;

export const easingSchema = z.enum([
  'linear',
  'ease-in',
  'ease-out',
  'ease-in-out',
  'expo-out',
  'back-out',
  'power3-inout',
]);

/** Throw-free parse result helper used by services and the admin studio. */
export type DocumentIssue = { path: string; message: string };

export function formatZodIssues(error: z.ZodError): DocumentIssue[] {
  return error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
}
