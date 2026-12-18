// GENERATED from be/src/templates/domain/design-locks.ts by be/scripts/sync-domain.mjs — do not edit.
import { tokenName } from './common.schema';
import type { DesignDocument, Layer, StylePolicy, TextStyle } from './design-document.schema';

/**
 * Compares a customer's design with the template version it was created from
 * and reports every change the template does not permit.
 *
 * The editor UI enforces the same rules, but the API must not trust the client:
 * DesignsService calls this on every save and rejects the save on violations.
 * This is what "templates define which elements are editable and which are
 * locked" means in practice, and what preserves the original composition.
 */

export type LockViolation = {
  pageId?: string;
  layerId?: string;
  rule:
    | 'canvas-locked'
    | 'pages-locked'
    | 'fields-locked'
    | 'layer-removed'
    | 'layer-type-changed'
    | 'layer-moved-page'
    | 'layer-order-changed'
    | 'property-locked'
    | 'style-not-allowed'
    | 'user-layer-not-allowed'
    | 'user-layer-limit'
    | 'background-locked'
    | 'palette-locked'
    | 'typography-locked';
  message: string;
};

const POSITION = ['x', 'y'] as const;
const SIZE = ['width', 'height'] as const;

export function findLockViolations(template: DesignDocument, design: DesignDocument): LockViolation[] {
  const v: LockViolation[] = [];
  const policy = template.editable;

  if (!deepEqual(template.canvas, design.canvas)) {
    v.push({ rule: 'canvas-locked', message: 'canvas size, bleed and fold are defined by the template' });
  }
  if (!deepEqual(template.fields.map(stripDefault), design.fields.map(stripDefault))) {
    v.push({ rule: 'fields-locked', message: 'field definitions are defined by the template' });
  }

  // Tokens: palette and typography
  if (!deepEqual(template.tokens.colors, design.tokens.colors)) {
    const allowed =
      policy.palette === 'free' ||
      (policy.palette === 'curated' && template.tokens.palettes.some((p) => sameKeysAndValues(p.colors, design.tokens.colors)));
    if (!allowed || !sameKeys(template.tokens.colors, design.tokens.colors)) {
      v.push({ rule: 'palette-locked', message: 'this palette change is not allowed by the template' });
    }
  }
  if (!deepEqual(template.tokens.fonts, design.tokens.fonts)) {
    const families = Object.values(design.tokens.fonts).map((f) => f.family);
    const allowed =
      sameKeys(template.tokens.fonts, design.tokens.fonts) &&
      (policy.typography === 'free' ||
        (policy.typography === 'curated' &&
          families.every((f) => policy.curatedFonts.includes(f) || Object.values(template.tokens.fonts).some((t) => t.family === f))));
    if (!allowed) v.push({ rule: 'typography-locked', message: 'this typography change is not allowed by the template' });
  }
  if (!deepEqual(template.tokens.palettes, design.tokens.palettes)) {
    v.push({ rule: 'palette-locked', message: 'curated palettes are defined by the template' });
  }

  // Pages: same pages, same order
  const tplPageIds = template.pages.map((p) => p.id);
  const dsnPageIds = design.pages.map((p) => p.id);
  if (!deepEqual(tplPageIds, dsnPageIds)) {
    v.push({ rule: 'pages-locked', message: 'pages cannot be added, removed or reordered' });
    return v; // layer comparison is meaningless without matching pages
  }

  const tplLayerPage = new Map<string, string>();
  for (const p of template.pages) for (const l of p.layers) tplLayerPage.set(l.id, p.id);

  let userLayerCount = 0;

  template.pages.forEach((tplPage, pi) => {
    const page = design.pages[pi];
    const pageId = page.id;

    if (!deepEqual(tplPage.background, page.background) && !policy.backgrounds) {
      v.push({ pageId, rule: 'background-locked', message: 'the background of this page is locked' });
    }
    if (tplPage.role !== page.role || tplPage.name !== page.name) {
      v.push({ pageId, rule: 'pages-locked', message: 'page name and role are defined by the template' });
    }

    const byId = new Map(page.layers.map((l) => [l.id, l] as const));

    // Template layers: present (unless removable), same type, only permitted changes.
    for (const tpl of tplPage.layers) {
      const layer = byId.get(tpl.id);
      if (!layer) {
        const elsewhere = design.pages.some((p) => p.layers.some((l) => l.id === tpl.id));
        if (elsewhere) {
          v.push({ pageId, layerId: tpl.id, rule: 'layer-moved-page', message: 'template layers cannot move between pages' });
        } else if (!tpl.editable.remove) {
          v.push({ pageId, layerId: tpl.id, rule: 'layer-removed', message: `layer "${tpl.name ?? tpl.id}" cannot be removed` });
        }
        continue;
      }
      if (layer.type !== tpl.type) {
        v.push({ pageId, layerId: tpl.id, rule: 'layer-type-changed', message: 'layer type cannot change' });
        continue;
      }
      checkLayer(tpl, layer, pageId, template, v);
    }

    // Template layers must keep their relative stacking order (composition).
    const tplOrder = tplPage.layers.map((l) => l.id).filter((id) => byId.has(id));
    const dsnOrder = page.layers.map((l) => l.id).filter((id) => tplLayerPage.get(id) === tplPage.id);
    if (!deepEqual(tplOrder, dsnOrder)) {
      v.push({ pageId, rule: 'layer-order-changed', message: 'the stacking order of template layers is locked' });
    }

    // User-added layers
    for (const layer of page.layers) {
      if (tplLayerPage.has(layer.id)) continue;
      userLayerCount++;
      if (layer.origin !== 'user' || layer.type === 'group' || !policy.addLayers.includes(layer.type)) {
        v.push({
          pageId,
          layerId: layer.id,
          rule: 'user-layer-not-allowed',
          message: `adding ${layer.type} layers is not allowed by this template`,
        });
      }
    }
  });

  if (userLayerCount > policy.maxUserLayers) {
    v.push({ rule: 'user-layer-limit', message: `at most ${policy.maxUserLayers} extra elements can be added` });
  }

  return v;
}

function checkLayer(tpl: Layer, layer: Layer, pageId: string, template: DesignDocument, v: LockViolation[]): void {
  const e = tpl.editable;
  const push = (prop: string) =>
    v.push({ pageId, layerId: tpl.id, rule: 'property-locked', message: `"${prop}" of "${tpl.name ?? tpl.id}" is locked` });

  // The policy itself, origin and grouping always belong to the template.
  if (!deepEqual(tpl.editable, layer.editable)) push('editable');
  if (layer.origin !== 'template') push('origin');
  if (tpl.groupId !== layer.groupId) push('groupId');
  if (tpl.blendMode !== layer.blendMode) push('blendMode');
  if (tpl.name !== layer.name) push('name');

  if (!e.position && POSITION.some((k) => tpl[k] !== layer[k])) push('position');
  if (!e.size && SIZE.some((k) => tpl[k] !== layer[k])) push('size');
  if (!e.rotation && tpl.rotation !== layer.rotation) push('rotation');
  if (!e.opacity && tpl.opacity !== layer.opacity) push('opacity');
  if (!e.visibility && tpl.visible !== layer.visible) push('visible');

  // Type-specific: split into "content" and "style/structure" properties.
  const { content, style, rest } = splitTypeProps(tpl, layer);
  if (!e.content && !deepEqual(content.tpl, content.layer)) push('content');
  if (!deepEqual(rest.tpl, rest.layer)) push('design');
  if (style) checkTextStyle(style.tpl, style.layer, e.style, pageId, tpl, template, v);
}

/** Separate what the "content" permission covers from fixed design properties. */
function splitTypeProps(tpl: Layer, layer: Layer) {
  const pick = (l: Layer, keys: string[]) => Object.fromEntries(keys.map((k) => [k, (l as Record<string, unknown>)[k]]));
  const common = ['id', 'type', 'name', 'groupId', 'x', 'y', 'width', 'height', 'rotation', 'opacity', 'visible', 'blendMode', 'editable', 'origin'];
  const others = (l: Layer, exclude: string[]) =>
    Object.fromEntries(Object.entries(l).filter(([k]) => !common.includes(k) && !exclude.includes(k)));

  switch (tpl.type) {
    case 'text': {
      const c = ['text'];
      return {
        content: { tpl: pick(tpl, c), layer: pick(layer, c) },
        style: { tpl: tpl.style, layer: (layer as typeof tpl).style },
        rest: { tpl: others(tpl, [...c, 'style']), layer: others(layer, [...c, 'style']) },
      };
    }
    case 'image': {
      const c = ['assetId', 'crop', 'filter'];
      return {
        content: { tpl: pick(tpl, c), layer: pick(layer, c) },
        style: null,
        rest: { tpl: others(tpl, c), layer: others(layer, c) },
      };
    }
    default:
      // shape / decor / group: no content; colours are governed by the palette.
      return { content: { tpl: {}, layer: {} }, style: null, rest: { tpl: others(tpl, []), layer: others(layer, []) } };
  }
}

function checkTextStyle(
  tpl: TextStyle,
  next: TextStyle,
  policy: StylePolicy | undefined,
  pageId: string,
  layer: Layer,
  template: DesignDocument,
  v: LockViolation[],
): void {
  const fail = (prop: string, why = 'is locked') =>
    v.push({ pageId, layerId: layer.id, rule: 'style-not-allowed', message: `${prop} of "${layer.name ?? layer.id}" ${why}` });

  const changed = (Object.keys({ ...tpl, ...next }) as (keyof TextStyle)[]).filter((k) => !deepEqual(tpl[k], next[k]));
  for (const key of changed) {
    switch (key) {
      case 'fontFamily':
      case 'fontToken':
      case 'fontWeight':
      case 'fontStyle': {
        const fonts = policy?.fonts ?? 'none';
        if (fonts === 'none') fail('font');
        else if (Array.isArray(fonts) && key === 'fontFamily' && !(next.fontFamily && fonts.includes(next.fontFamily))) {
          fail('font', `must be one of: ${fonts.join(', ')}`);
        } else if (Array.isArray(fonts) && key === 'fontToken') {
          const fam = next.fontToken ? template.tokens.fonts[next.fontToken]?.family : undefined;
          if (!fam || !fonts.includes(fam)) fail('font', `must be one of: ${fonts.join(', ')}`);
        }
        break;
      }
      case 'color': {
        const colors = policy?.colors ?? 'none';
        if (colors === 'none') fail('colour');
        else if (colors === 'palette' && !isPaletteColor(next.color, template)) fail('colour', 'must come from the palette');
        break;
      }
      case 'fontSize': {
        const range = policy?.fontSize;
        if (!range) fail('font size');
        else if (next.fontSize < range.min || next.fontSize > range.max) {
          fail('font size', `must be between ${range.min} and ${range.max}`);
        }
        break;
      }
      case 'letterSpacing':
      case 'lineHeight':
        if (!policy?.spacing) fail('spacing');
        break;
      case 'textAlign':
      case 'textTransform':
        if (!policy?.alignment) fail('alignment');
        break;
      default:
        fail(key);
    }
  }
}

function isPaletteColor(color: string, template: DesignDocument): boolean {
  const name = tokenName(color);
  if (name) return name in template.tokens.colors;
  const all = [
    ...Object.values(template.tokens.colors),
    ...template.tokens.palettes.flatMap((p) => Object.values(p.colors)),
  ].map((c) => c.toLowerCase());
  return all.includes(color.toLowerCase());
}

/* ─────────────── helpers ─────────────── */

function stripDefault<T extends { defaultValue?: unknown }>(f: T): Omit<T, 'defaultValue'> {
  const { defaultValue: _ignored, ...rest } = f;
  return rest;
}

function sameKeys(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
  const ka = Object.keys(a).sort();
  const kb = Object.keys(b).sort();
  return deepEqual(ka, kb);
}

function sameKeysAndValues(a: Record<string, string>, b: Record<string, string>): boolean {
  return sameKeys(a, b) && Object.keys(a).every((k) => a[k].toLowerCase() === b[k].toLowerCase());
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    const bb = b as unknown[];
    return a.length === bb.length && a.every((x, i) => deepEqual(x, bb[i]));
  }
  const ao = a as Record<string, unknown>;
  const bo = b as Record<string, unknown>;
  const keys = new Set([...Object.keys(ao), ...Object.keys(bo)]);
  for (const k of keys) {
    // treat missing and undefined as equal (JSON round-trips drop undefined)
    if (!deepEqual(ao[k], bo[k])) return false;
  }
  return true;
}
