import { experienceSchema } from './experience.schema.js';
import { findStoryViolations, storyDocumentSchema, type StoryDocument, type StoryDocumentInput } from './story-document.schema.js';

function graduationStory(): StoryDocumentInput {
  return {
    schemaVersion: 1,
    kind: 'story',
    tokens: {
      colors: { night: '#0E1726', chalk: '#F2EEE3', accent: '#D9A441' },
      fonts: { display: { family: 'Fraunces', weight: 600, style: 'normal' }, body: { family: 'Inter', weight: 400, style: 'normal' } },
      palettes: [],
    },
    fields: [
      { key: 'graduate', label: 'Tân cử nhân', type: 'name', required: true },
      { key: 'ceremony', label: 'Lễ tốt nghiệp', type: 'datetime', required: true },
    ],
    scenes: [
      {
        id: 'opening',
        type: 'opening',
        name: 'Mở đầu',
        layout: 'centered',
        background: { type: 'solid', color: 'token:night' },
        tone: 'light',
        locked: true,
        blocks: [{ id: 'title', type: 'text', variant: 'display', text: 'Class of 2027', reveal: 'stagger-letters' }],
        scroll: { mode: 'pinned', length: 2, parallax: 0.4, snap: false },
        timeline: [{ target: 'title', property: 'scale', keyframes: [{ at: 0, value: 1 }, { at: 1, value: 1.4 }] }],
      },
      {
        id: 'details',
        type: 'details',
        name: 'Thông tin',
        layout: 'ticket',
        background: { type: 'solid', color: 'token:chalk' },
        blocks: [{ id: 'info', type: 'event-details', fieldKeys: ['graduate', 'ceremony'] }],
      },
      {
        id: 'rsvp',
        type: 'rsvp',
        name: 'Xác nhận',
        layout: 'centered',
        locked: true,
        background: { type: 'solid', color: 'token:night' },
        blocks: [{ id: 'form', type: 'rsvp' }],
      },
    ],
    editable: { addScenes: true, allowedSceneTypes: ['gallery', 'story', 'timeline'], maxScenes: 10, reorder: true },
  };
}

const parse = (i: StoryDocumentInput) => storyDocumentSchema.parse(i);

describe('storyDocumentSchema', () => {
  it('parses a valid story with defaults', () => {
    const doc = parse(graduationStory());
    expect(doc.scenes[1].transition.enter).toBe('fade');
    expect(doc.scenes[1].scroll.mode).toBe('flow');
  });

  it('rejects animations targeting missing blocks, unknown fields and multiple RSVP scenes', () => {
    const input = graduationStory();
    input.scenes[0].timeline = [{ target: 'ghost', property: 'opacity', keyframes: [{ at: 0, value: 0 }, { at: 1, value: 1 }] }];
    input.scenes[1].blocks = [{ id: 'info', type: 'event-details', fieldKeys: ['venue'] }];
    input.scenes.push({ ...input.scenes[2], id: 'rsvp-2' });

    const msgs = storyDocumentSchema.safeParse(input).error!.issues.map((i) => i.message);
    expect(msgs).toEqual(
      expect.arrayContaining(['animation targets unknown block "ghost"', 'unknown field "venue"', 'only one RSVP scene is allowed']),
    );
  });
});

describe('findStoryViolations', () => {
  const t = parse(graduationStory());
  const clone = (s: StoryDocument) => structuredClone(s);

  it('allows adding permitted scenes and reordering unlocked ones', () => {
    const s = clone(t);
    s.scenes.splice(1, 0, { ...s.scenes[1], id: 'memories', type: 'gallery', name: 'Kỷ niệm', locked: false, blocks: [] });
    expect(findStoryViolations(t, s)).toEqual([]);
  });

  it('rejects removing locked scenes, disallowed types and swapping locked order', () => {
    const s = clone(t);
    s.scenes = s.scenes.filter((x) => x.id !== 'rsvp');
    s.scenes.push({ ...s.scenes[1], id: 'party', type: 'countdown', name: 'Đếm ngược' });
    expect(findStoryViolations(t, s)).toEqual(['scene "Xác nhận" is required by the template', '"countdown" scenes are not available']);

    const r = clone(t);
    r.scenes.reverse();
    expect(findStoryViolations(t, r)).toContain('locked scenes must keep their order');
  });
});

describe('experienceSchema', () => {
  it('fills physical defaults for an envelope card', () => {
    const exp = experienceSchema.parse({
      schemaVersion: 1,
      format: 'envelope-card',
      envelope: { color: '#E8DCC8' },
    });
    expect(exp.envelope!.seal.type).toBe('wax');
    expect(exp.paper.thicknessMm).toBe(0.45);
    expect(exp.fallback).toBe('css-3d');
  });
});
