import { designDocumentSchema, type DesignDocument } from './design-document.schema.js';
import { findLockViolations } from './design-locks.js';
import { aureliaWeddingTemplate } from './fixtures/aurelia-wedding.fixture.js';

const parse = () => designDocumentSchema.parse(aureliaWeddingTemplate());
const clone = (d: DesignDocument): DesignDocument => structuredClone(d);
const layer = (d: DesignDocument, id: string) => d.pages[0].layers.find((l) => l.id === id)!;
const rules = (t: DesignDocument, d: DesignDocument) => findLockViolations(t, d).map((v) => v.rule);

describe('designDocumentSchema', () => {
  it('parses a valid template and applies defaults', () => {
    const doc = parse();
    expect(doc.pages[0].layers[0].editable.content).toBe(false);
    expect(doc.pages[0].layers[0].rotation).toBe(0);
  });

  it('rejects unknown colour tokens, fields and duplicate ids', () => {
    const input = aureliaWeddingTemplate();
    const layers = input.pages[0].layers;
    layers.push({ ...layers[0], id: 'names' });
    (layers[1] as { fieldKey?: string }).fieldKey = 'nope';
    input.pages[0].background = { type: 'solid', color: 'token:missing' };

    const result = designDocumentSchema.safeParse(input);
    expect(result.success).toBe(false);
    const messages = result.error!.issues.map((i) => i.message).join('\n');
    expect(messages).toContain('duplicate layer id "names"');
    expect(messages).toContain('unknown field "nope"');
    expect(messages).toContain('unknown colour token "missing"');
  });
});

describe('findLockViolations', () => {
  it('accepts an unchanged design', () => {
    const t = parse();
    expect(findLockViolations(t, clone(t))).toEqual([]);
  });

  it('allows permitted edits: text, photo, palette swap, allowed font and size', () => {
    const t = parse();
    const d = clone(t);
    const names = layer(d, 'names');
    if (names.type !== 'text') throw new Error();
    names.text = 'Lan Anh & Đức Huy';
    names.style.fontFamily = 'Playfair Display';
    names.style.fontSize = 26;
    names.style.color = '#2B2340'; // from curated palette
    const portrait = layer(d, 'portrait');
    if (portrait.type !== 'image') throw new Error();
    portrait.assetId = 'asset_user_photo';
    portrait.crop = { ...portrait.crop, scale: 1.4, offsetX: 0.4, rotation: 5 };
    portrait.x = 30;
    d.tokens.colors = { ...t.tokens.palettes[0].colors };

    expect(findLockViolations(t, d)).toEqual([]);
  });

  it('rejects moving a locked layer and changing a locked decor', () => {
    const t = parse();
    const d = clone(t);
    layer(d, 'names').x = 0;
    const frame = layer(d, 'botanical-frame');
    if (frame.type !== 'decor') throw new Error();
    frame.finish = 'none';
    frame.recolor = { ink: '#ff0000' };

    const v = findLockViolations(t, d);
    expect(v.filter((x) => x.rule === 'property-locked').map((x) => `${x.layerId}:${x.message}`)).toEqual([
      'botanical-frame:"design" of "botanical-frame" is locked',
      'names:"position" of "names" is locked',
    ].sort((a, b) => (a < b ? -1 : 1)));
  });

  it('enforces the text style policy', () => {
    const t = parse();
    const d = clone(t);
    const names = layer(d, 'names');
    if (names.type !== 'text') throw new Error();
    names.style.fontFamily = 'Comic Sans MS';
    names.style.fontSize = 40;
    names.style.color = '#ff00ff';
    names.style.letterSpacing = 0.3;

    const messages = findLockViolations(t, d).map((x) => x.message);
    expect(messages).toEqual(
      expect.arrayContaining([
        expect.stringContaining('must be one of: Cormorant Garamond, Playfair Display'),
        expect.stringContaining('must be between 16 and 28'),
        expect.stringContaining('must come from the palette'),
        expect.stringContaining('spacing'),
      ]),
    );
  });

  it('only allows removing layers marked removable', () => {
    const t = parse();
    const d = clone(t);
    d.pages[0].layers = d.pages[0].layers.filter((l) => l.id !== 'portrait');
    expect(findLockViolations(t, d)).toEqual([]);

    d.pages[0].layers = d.pages[0].layers.filter((l) => l.id !== 'names');
    expect(rules(t, d)).toEqual(['layer-removed']);
  });

  it('keeps the stacking order of template layers', () => {
    const t = parse();
    const d = clone(t);
    d.pages[0].layers.reverse();
    expect(rules(t, d)).toContain('layer-order-changed');
  });

  it('limits user-added layers by type and count', () => {
    const t = parse();
    const d = clone(t);
    const sticker = (id: string) => ({
      id,
      type: 'decor' as const,
      origin: 'user' as const,
      assetId: 'asset_sticker',
      x: 5,
      y: 5,
      width: 10,
      height: 10,
      rotation: 0,
      opacity: 1,
      visible: true,
      blendMode: 'normal' as const,
      finish: 'none' as const,
      editable: { content: true, position: true, size: true, rotation: true, opacity: true, visibility: true, remove: true },
    });
    d.pages[0].layers.push(sticker('u1'), sticker('u2'));
    expect(findLockViolations(t, d)).toEqual([]);

    d.pages[0].layers.push(sticker('u3'));
    expect(rules(t, d)).toEqual(['user-layer-limit']);

    const photo = { ...sticker('u4'), type: 'image' as const, assetId: 'x' } as unknown as DesignDocument['pages'][0]['layers'][0];
    d.pages[0].layers.splice(3, 1, photo);
    expect(rules(t, d)).toContain('user-layer-not-allowed');
  });

  it('rejects free palette changes, background, canvas and page edits', () => {
    const t = parse();
    const d = clone(t);
    d.tokens.colors.gold = '#00ff00';
    d.pages[0].background = { type: 'solid', color: '#ffffff' };
    d.canvas.width = 120;
    expect(rules(t, d)).toEqual(expect.arrayContaining(['palette-locked', 'background-locked', 'canvas-locked']));

    const p = clone(t);
    p.pages.push({ ...p.pages[0], id: 'back', role: 'back' });
    expect(rules(t, p)).toEqual(['pages-locked']);
  });

  it('prevents users from unlocking a layer by editing its policy', () => {
    const t = parse();
    const d = clone(t);
    layer(d, 'botanical-frame').editable.position = true;
    layer(d, 'botanical-frame').x = 10;
    expect(findLockViolations(t, d).map((v) => v.message)).toEqual(
      expect.arrayContaining([expect.stringContaining('"editable"'), expect.stringContaining('"position"')]),
    );
  });
});
