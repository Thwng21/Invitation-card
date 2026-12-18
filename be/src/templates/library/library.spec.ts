import { compileTemplate } from './seed-library.js';
import { TEMPLATE_LIBRARY } from './templates.js';

const outline = ['opening', 'envelope', 'couple', 'introduction', 'story', 'timeline', 'gallery', 'details', 'schedule', 'location', 'countdown', 'gift', 'rsvp'];

describe('template library', () => {
  it.each(TEMPLATE_LIBRARY.map((t) => [t.code, t] as const))('%s compiles against the domain schemas', (_code, spec) => {
    const { design } = compileTemplate(spec, outline);
    expect(design.pages.length).toBeGreaterThan(0);
  });

  it('has unique codes and slugs', () => {
    expect(new Set(TEMPLATE_LIBRARY.map((t) => t.code)).size).toBe(TEMPLATE_LIBRARY.length);
    expect(new Set(TEMPLATE_LIBRARY.map((t) => t.slug)).size).toBe(TEMPLATE_LIBRARY.length);
  });

  it('keeps every layer inside the bleed box', () => {
    for (const spec of TEMPLATE_LIBRARY) {
      const { design } = compileTemplate(spec, outline);
      const { width, height, bleed } = design.canvas;
      for (const page of design.pages) {
        for (const l of page.layers) {
          if (l.type !== 'text') continue;
          expect.soft(l.x, `${spec.code}/${l.id}`).toBeGreaterThanOrEqual(-bleed);
          expect.soft(l.y + l.height, `${spec.code}/${l.id}`).toBeLessThanOrEqual(height);
          expect.soft(l.x + l.width, `${spec.code}/${l.id}`).toBeLessThanOrEqual(width + bleed);
        }
      }
    }
  });

  it('is not a set of recolours: no two templates share a layer layout', () => {
    const fingerprint = (spec: (typeof TEMPLATE_LIBRARY)[number]) =>
      JSON.stringify(compileTemplate(spec, outline).design.pages[0].layers.map((l) => [l.type, Math.round(l.x), Math.round(l.y), Math.round(l.width)]));
    const prints = TEMPLATE_LIBRARY.map(fingerprint);
    expect(new Set(prints).size).toBe(prints.length);
  });

  it('gives every online template its own 3D world', () => {
    const worlds = TEMPLATE_LIBRARY.filter((t) => t.story).map((spec) => {
      const { experience } = compileTemplate(spec, outline);
      expect(experience?.ambient, spec.code).toBeDefined();
      const a = experience!.ambient!;
      return JSON.stringify([a.motif, a.flower, a.particles, a.sky, a.ribbonColor, a.palette]);
    });
    expect(new Set(worlds).size).toBe(worlds.length);
  });
});
