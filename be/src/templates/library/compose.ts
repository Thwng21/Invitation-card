import type { DesignDocumentInput } from '../domain/design-document.schema.js';
import type { Experience3DInput } from '../domain/experience.schema.js';

/**
 * Small authoring kit for the platform's own templates. Geometry is in mm on
 * the trim box, font sizes in pt. Text the customer fills in is bound to a
 * field (`field`), styled text is locked unless `edit` is given, decor is
 * always locked: the design stays the designer's.
 */

export type LayerInput = DesignDocumentInput['pages'][number]['layers'][number];
export type FieldInput = NonNullable<DesignDocumentInput['fields']>[number];
export type Box = [x: number, y: number, w: number, h: number];

export const SIZES = {
  a6: { width: 105, height: 148 },
  a6Landscape: { width: 148, height: 105 },
  square: { width: 140, height: 140 },
  fiveBySeven: { width: 127, height: 178 },
} as const;

type TextOpts = {
  font: string; // font token
  size: number;
  color?: string;
  align?: 'left' | 'center' | 'right';
  transform?: 'none' | 'uppercase';
  tracking?: number;
  leading?: number;
  /** Bind to a field: the customer edits the field, the layer follows. */
  field?: string;
  /** Free text the customer may rewrite (without a field). */
  editable?: boolean;
  maxLines?: number;
  features?: string[];
  rotation?: number;
  opacity?: number;
};

export function text(id: string, value: string, [x, y, width, height]: Box, o: TextOpts): LayerInput {
  const canEdit = Boolean(o.field || o.editable);
  return {
    id,
    type: 'text',
    text: value,
    fieldKey: o.field,
    x,
    y,
    width,
    height,
    rotation: o.rotation ?? 0,
    opacity: o.opacity ?? 1,
    maxLines: o.maxLines,
    style: {
      fontToken: o.font,
      fontSize: o.size,
      color: o.color ?? 'token:ink',
      textAlign: o.align ?? 'center',
      textTransform: o.transform ?? 'none',
      letterSpacing: o.tracking ?? 0,
      lineHeight: o.leading ?? 1.2,
      fontFeatures: o.features ?? [],
    },
    editable: canEdit
      ? {
          content: true,
          position: false,
          size: false,
          rotation: false,
          opacity: false,
          visibility: !o.field,
          remove: false,
          style: { fonts: 'none', colors: 'palette', fontSize: { min: round(o.size * 0.75), max: round(o.size * 1.2) }, spacing: false, alignment: false },
        }
      : undefined,
  };
}

export function ornament(
  id: string,
  name: string,
  [x, y, width, height]: Box,
  o: { ink?: string; accent?: string; fill?: string; finish?: 'none' | 'gold-foil' | 'silver-foil' | 'rose-foil' | 'emboss' | 'deboss'; rotation?: number; opacity?: number; optional?: boolean } = {},
): LayerInput {
  return {
    id,
    type: 'decor',
    assetId: `orn:${name}`,
    x,
    y,
    width,
    height,
    rotation: o.rotation ?? 0,
    opacity: o.opacity ?? 1,
    recolor: { ink: o.ink ?? 'token:ink', accent: o.accent ?? 'token:accent', fill: o.fill ?? 'token:paper' },
    finish: o.finish ?? 'none',
    // Some flourishes may be hidden by the customer, never moved or recoloured.
    editable: o.optional ? { content: false, position: false, size: false, rotation: false, opacity: false, visibility: true, remove: false } : undefined,
  };
}

export function rect(id: string, [x, y, width, height]: Box, o: { fill?: string; stroke?: string; strokeWidth?: number; radius?: number; opacity?: number; shape?: 'rect' | 'ellipse' }): LayerInput {
  return {
    id,
    type: 'shape',
    shape: o.shape ?? 'rect',
    x,
    y,
    width,
    height,
    opacity: o.opacity ?? 1,
    fill: o.fill ? { type: 'solid', color: o.fill } : { type: 'none' },
    stroke: o.stroke ? { color: o.stroke, width: o.strokeWidth ?? 0.3 } : undefined,
    cornerRadius: o.radius ?? 0,
  };
}

/** A hairline rule. */
export function rule(id: string, x: number, y: number, width: number, color = 'token:accent', weight = 0.25): LayerInput {
  return rect(id, [x, y, width, weight], { fill: color });
}

export function photo(id: string, [x, y, width, height]: Box, placeholder: string, mask: 'rect' | 'ellipse' | 'arch' = 'rect', o: { filter?: 'none' | 'mono' | 'warm' | 'film' | 'sepia'; radius?: number } = {}): LayerInput {
  return {
    id,
    type: 'image',
    assetId: null,
    placeholder,
    x,
    y,
    width,
    height,
    mask: mask === 'rect' ? { shape: 'rect', radius: o.radius ?? 0 } : { shape: mask },
    filter: o.filter ?? 'none',
    minSourcePx: 1200,
    editable: { content: true, position: false, size: false, rotation: false, opacity: false, visibility: true, remove: true },
  };
}

export const f = {
  name: (key: string, label: string, value: string): FieldInput => ({ key, label, type: 'name', required: true, defaultValue: value, maxLength: 40 }),
  text: (key: string, label: string, value: string, max = 120, required = false): FieldInput => ({ key, label, type: 'text', required, defaultValue: value, maxLength: max }),
  long: (key: string, label: string, value: string, max = 400): FieldInput => ({ key, label, type: 'longtext', defaultValue: value, maxLength: max }),
  time: (key: string, label: string, value: string): FieldInput => ({ key, label, type: 'time', required: true, defaultValue: value }),
  /** Machine-readable start time; drives countdowns, reminders and calendar files. */
  eventAt: (value: string): FieldInput => ({ key: 'event_at', label: 'Thời điểm bắt đầu', type: 'datetime', required: true, defaultValue: value }),
  address: (key: string, label: string, value: string): FieldInput => ({ key, label, type: 'address', required: true, defaultValue: value, maxLength: 200 }),
  guest: (): FieldInput => ({ key: 'guest', label: 'Lời mời cá nhân', type: 'text', personalization: 'guest.salutation', defaultValue: 'Quý khách' }),
};

type DocOpts = {
  size: { width: number; height: number };
  colors: Record<string, string>;
  fonts: Record<string, { family: string; weight?: number; style?: 'normal' | 'italic' }>;
  palettes?: { id: string; name: string; colors: Record<string, string> }[];
  fields: FieldInput[];
  pages: DesignDocumentInput['pages'];
  /** Fonts the customer may swap to on editable text. */
  curatedFonts?: string[];
  freeform?: boolean;
  fold?: 'none' | 'half-vertical';
};

export function design(o: DocOpts): DesignDocumentInput {
  return {
    schemaVersion: 1,
    kind: 'card',
    canvas: { unit: 'mm', ...o.size, bleed: 3, safeMargin: 5, fold: o.fold ?? 'none', printDpi: 300 },
    tokens: {
      colors: o.colors,
      fonts: Object.fromEntries(Object.entries(o.fonts).map(([k, v]) => [k, { family: v.family, weight: v.weight ?? 400, style: v.style ?? 'normal' }])),
      palettes: o.palettes ?? [],
    },
    fields: o.fields,
    pages: o.pages,
    editable: o.freeform
      ? { addLayers: ['text', 'image', 'decor', 'shape'], maxUserLayers: 24, backgrounds: true, palette: 'free', typography: 'curated', curatedFonts: o.curatedFonts ?? [] }
      : { addLayers: ['text'], maxUserLayers: 3, backgrounds: false, palette: 'curated', typography: o.curatedFonts?.length ? 'curated' : 'none', curatedFonts: o.curatedFonts ?? [] },
  };
}

export function solid(color: string) {
  return { type: 'solid' as const, color };
}

export function linear(angle: number, ...colors: string[]) {
  return { type: 'linear-gradient' as const, angle, stops: colors.map((color, i) => ({ offset: i / (colors.length - 1), color })) };
}

export function radial(center: [number, number], ...colors: string[]) {
  return { type: 'radial-gradient' as const, center, stops: colors.map((color, i) => ({ offset: i / (colors.length - 1), color })) };
}

export function envelopeExperience(o: {
  paper: string;
  envelope: string;
  flap?: 'pointed' | 'straight' | 'curved' | 'deep-v';
  seal?: { type: 'wax' | 'sticker' | 'ribbon' | 'string-tie' | 'none'; color?: string };
  lighting?: Experience3DInput['lighting'];
  surface?: Experience3DInput['surface'];
  edge?: 'straight' | 'deckled' | 'rounded' | 'gilded';
  edgeColor?: string;
}): Experience3DInput {
  return {
    schemaVersion: 1,
    format: 'envelope-card',
    paper: { color: o.paper, thicknessMm: 0.6, roughness: 0.85, sheen: 0.1, edge: o.edge ?? 'straight', edgeColor: o.edgeColor },
    envelope: { color: o.envelope, flap: o.flap ?? 'pointed', seal: { type: o.seal?.type ?? 'wax', color: o.seal?.color ?? '#7a1f2b' }, addressing: 'guest-salutation' },
    lighting: o.lighting ?? 'studio-soft',
    surface: o.surface ?? 'linen',
  };
}

function round(n: number) {
  return Math.round(n * 10) / 10;
}
