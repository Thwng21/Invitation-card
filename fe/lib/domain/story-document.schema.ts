// GENERATED from be/src/templates/domain/story-document.schema.ts by be/scripts/sync-domain.mjs — do not edit.
import { z } from 'zod';
import {
  assetIdSchema,
  colorSchema,
  designTokensSchema,
  easingSchema,
  fieldSchema,
  fillSchema,
  nodeIdSchema,
} from './common.schema';

/**
 * StoryDocument — a scrolling, cinematic invitation made of scenes.
 *
 * Each scene is self-contained: its own background, layout variant, content
 * blocks, enter transition, scroll behaviour (flow or pinned) and a keyframe
 * timeline driven by scroll progress (0 → 1 while the scene is on screen).
 * The web renderer maps this to GSAP ScrollTrigger timelines + Lenis; with
 * prefers-reduced-motion it renders the same scenes as a static sequence.
 */
export const STORY_DOCUMENT_SCHEMA_VERSION = 1;

export const SCENE_TYPES = [
  'opening', // cinematic title card
  'envelope', // 3D envelope opening (uses Experience3D)
  'introduction', // host / couple / graduate introduction
  'couple', // two-person introduction (wedding, engagement)
  'story', // narrative text + imagery (love story, personal journey)
  'timeline', // dated milestones
  'gallery', // photo memories
  'details', // event date/time/dress code, bound to fields
  'schedule', // programme of the day
  'location', // venue + map
  'countdown',
  'rsvp',
  'gift', // bank / QR gift info (weddings)
  'closing',
  'custom',
] as const;
export type SceneType = (typeof SCENE_TYPES)[number];

const reveal = z.enum(['none', 'fade', 'rise', 'mask-wipe', 'clip-circle', 'blur-in', 'stagger-words', 'stagger-letters']);

const blockBase = {
  id: nodeIdSchema,
  reveal: reveal.default('fade'),
  /** 0 = in the scene plane; positive = closer (moves faster) for parallax. */
  depth: z.number().min(-1).max(1).default(0),
};

const storyImageSchema = z.object({
  assetId: assetIdSchema.nullable(),
  alt: z.string().max(200).default(''),
  caption: z.string().max(300).optional(),
  focalPoint: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]).default([0.5, 0.5]),
});

export const sceneBlockSchema = z.discriminatedUnion('type', [
  z.object({
    ...blockBase,
    type: z.literal('text'),
    variant: z.enum(['eyebrow', 'display', 'heading', 'body', 'quote', 'signature']),
    text: z.string().max(4000),
    fieldKey: nodeIdSchema.optional(),
    fontToken: z.string().optional(),
    color: colorSchema.optional(),
    align: z.enum(['left', 'center', 'right']).default('center'),
  }),
  z.object({
    ...blockBase,
    type: z.literal('image'),
    image: storyImageSchema,
    shape: z.enum(['rect', 'arch', 'circle', 'polaroid', 'full-bleed']).default('rect'),
  }),
  z.object({
    ...blockBase,
    type: z.literal('gallery'),
    layout: z.enum(['masonry', 'filmstrip', 'stack', 'carousel', 'grid']),
    images: z.array(storyImageSchema).max(60),
  }),
  z.object({
    ...blockBase,
    type: z.literal('timeline'),
    items: z
      .array(
        z.object({
          id: nodeIdSchema,
          date: z.string().max(40),
          title: z.string().max(120),
          text: z.string().max(1000).optional(),
          image: storyImageSchema.optional(),
        }),
      )
      .max(40),
  }),
  z.object({
    ...blockBase,
    type: z.literal('person'),
    role: z.string().max(60), // "Chú rể", "Tân cử nhân"
    nameFieldKey: nodeIdSchema.optional(),
    name: z.string().max(120),
    bio: z.string().max(1000).optional(),
    image: storyImageSchema.optional(),
  }),
  z.object({
    ...blockBase,
    type: z.literal('event-details'),
    /** Field keys shown, in order (date, time, venue, dress code …). */
    fieldKeys: z.array(nodeIdSchema).min(1).max(12),
    style: z.enum(['card', 'inline', 'ticket']).default('card'),
  }),
  z.object({
    ...blockBase,
    type: z.literal('map'),
    /** Index into Invitation.venues. */
    venueIndex: z.number().int().min(0).default(0),
    style: z.enum(['illustrated', 'minimal', 'satellite']).default('minimal'),
  }),
  z.object({ ...blockBase, type: z.literal('countdown'), targetFieldKey: nodeIdSchema }),
  z.object({ ...blockBase, type: z.literal('rsvp'), heading: z.string().max(120).optional() }),
  z.object({
    ...blockBase,
    type: z.literal('decor'),
    assetId: assetIdSchema,
    recolor: z.record(z.string(), colorSchema).optional(),
  }),
  z.object({
    ...blockBase,
    type: z.literal('qr-gift'),
    label: z.string().max(120),
    image: storyImageSchema,
    accountText: z.string().max(300).optional(),
  }),
]);
export type SceneBlock = z.infer<typeof sceneBlockSchema>;

export const ANIMATABLE = ['opacity', 'x', 'y', 'scale', 'rotate', 'blur', 'clipInset'] as const;

export const keyframeTrackSchema = z.object({
  /** Block id, or "background". */
  target: z.string(),
  property: z.enum(ANIMATABLE),
  easing: easingSchema.default('ease-in-out'),
  keyframes: z
    .array(z.object({ at: z.number().min(0).max(1), value: z.number() }))
    .min(2)
    .max(16)
    .refine((k) => k.every((f, i) => i === 0 || f.at >= k[i - 1].at), 'keyframes must be ordered by "at"'),
});

export const sceneSchema = z.object({
  id: nodeIdSchema,
  type: z.enum(SCENE_TYPES),
  name: z.string().max(80),
  /** Layout variant implemented by the scene renderer registry (e.g. "split-left"). */
  layout: z.string().regex(/^[a-z0-9-]{1,40}$/),
  background: z.union([
    fillSchema,
    z.object({ type: z.literal('video'), assetId: assetIdSchema, posterAssetId: assetIdSchema, overlay: colorSchema.optional() }),
  ]),
  /** Text colour scheme over the background. */
  tone: z.enum(['light', 'dark']).default('dark'),
  blocks: z.array(sceneBlockSchema).max(40),
  transition: z
    .object({
      enter: z.enum(['none', 'fade', 'slide-up', 'curtain', 'iris', 'page-turn', 'zoom-through', 'ink-bleed']),
      durationMs: z.number().int().min(0).max(4000).default(900),
      easing: easingSchema.default('expo-out'),
    })
    .default({ enter: 'fade', durationMs: 900, easing: 'expo-out' }),
  scroll: z
    .object({
      mode: z.enum(['flow', 'pinned']).default('flow'),
      /** Scroll distance of a pinned scene, in viewport heights. */
      length: z.number().min(1).max(6).default(1),
      parallax: z.number().min(0).max(1).default(0.3),
      snap: z.boolean().default(false),
    })
    .default({ mode: 'flow', length: 1, parallax: 0.3, snap: false }),
  timeline: z.array(keyframeTrackSchema).max(40).default([]),
  /** Designer-locked scenes cannot be removed or reordered by the customer. */
  locked: z.boolean().default(false),
});
export type Scene = z.infer<typeof sceneSchema>;

export const storyDocumentSchema = z
  .object({
    schemaVersion: z.literal(STORY_DOCUMENT_SCHEMA_VERSION),
    kind: z.literal('story'),
    tokens: designTokensSchema,
    fields: z.array(fieldSchema).max(60).default([]),
    music: z
      .object({ assetId: assetIdSchema, startAtMs: z.number().int().min(0).default(0), volume: z.number().min(0).max(1).default(0.6) })
      .optional(),
    scenes: z.array(sceneSchema).min(1).max(40),
    editable: z
      .object({
        addScenes: z.boolean().default(true),
        allowedSceneTypes: z.array(z.enum(SCENE_TYPES)).default([...SCENE_TYPES]),
        maxScenes: z.number().int().min(1).max(40).default(20),
        reorder: z.boolean().default(true),
      })
      .default({ addScenes: true, allowedSceneTypes: [...SCENE_TYPES], maxScenes: 20, reorder: true }),
  })
  .superRefine((doc, ctx) => {
    const sceneIds = new Set<string>();
    const fieldKeys = new Set(doc.fields.map((f) => f.key));
    let rsvpCount = 0;

    if (doc.scenes.length > doc.editable.maxScenes) {
      ctx.addIssue({ code: 'custom', path: ['scenes'], message: `at most ${doc.editable.maxScenes} scenes` });
    }

    doc.scenes.forEach((scene, s) => {
      if (sceneIds.has(scene.id)) {
        ctx.addIssue({ code: 'custom', path: ['scenes', s, 'id'], message: `duplicate scene id "${scene.id}"` });
      }
      sceneIds.add(scene.id);
      if (scene.type === 'rsvp') rsvpCount++;

      const blockIds = new Set<string>();
      scene.blocks.forEach((block, b) => {
        if (blockIds.has(block.id)) {
          ctx.addIssue({ code: 'custom', path: ['scenes', s, 'blocks', b, 'id'], message: `duplicate block id "${block.id}"` });
        }
        blockIds.add(block.id);
        for (const key of referencedFieldKeys(block)) {
          if (!fieldKeys.has(key)) {
            ctx.addIssue({ code: 'custom', path: ['scenes', s, 'blocks', b], message: `unknown field "${key}"` });
          }
        }
      });

      scene.timeline.forEach((track, t) => {
        if (track.target !== 'background' && !blockIds.has(track.target)) {
          ctx.addIssue({
            code: 'custom',
            path: ['scenes', s, 'timeline', t, 'target'],
            message: `animation targets unknown block "${track.target}"`,
          });
        }
      });
    });

    if (rsvpCount > 1) ctx.addIssue({ code: 'custom', path: ['scenes'], message: 'only one RSVP scene is allowed' });
  });

export type StoryDocument = z.infer<typeof storyDocumentSchema>;
export type StoryDocumentInput = z.input<typeof storyDocumentSchema>;

function referencedFieldKeys(block: SceneBlock): string[] {
  switch (block.type) {
    case 'text':
      return block.fieldKey ? [block.fieldKey] : [];
    case 'person':
      return block.nameFieldKey ? [block.nameFieldKey] : [];
    case 'event-details':
      return block.fieldKeys;
    case 'countdown':
      return [block.targetFieldKey];
    default:
      return [];
  }
}

/**
 * Structural rules a customer's story must keep relative to its template:
 * locked scenes stay, in their original relative order, unmodified in type;
 * added scenes must be of an allowed type.
 */
export function findStoryViolations(template: StoryDocument, story: StoryDocument): string[] {
  const out: string[] = [];
  const tplById = new Map(template.scenes.map((s) => [s.id, s] as const));
  const ids = story.scenes.map((s) => s.id);

  for (const tpl of template.scenes.filter((s) => s.locked)) {
    const scene = story.scenes.find((s) => s.id === tpl.id);
    if (!scene) out.push(`scene "${tpl.name}" is required by the template`);
    else if (scene.type !== tpl.type || !scene.locked) out.push(`scene "${tpl.name}" is locked`);
  }

  const tplOrder = template.scenes.map((s) => s.id).filter((id) => ids.includes(id));
  const keptOrder = ids.filter((id) => tplById.has(id));
  if (!template.editable.reorder && tplOrder.join() !== keptOrder.join()) {
    out.push('scenes cannot be reordered in this template');
  }
  const lockedTpl = tplOrder.filter((id) => tplById.get(id)?.locked);
  const lockedKept = keptOrder.filter((id) => tplById.get(id)?.locked);
  if (lockedTpl.join() !== lockedKept.join()) out.push('locked scenes must keep their order');

  for (const scene of story.scenes) {
    if (tplById.has(scene.id)) continue;
    if (!template.editable.addScenes) out.push('scenes cannot be added in this template');
    else if (!template.editable.allowedSceneTypes.includes(scene.type)) out.push(`"${scene.type}" scenes are not available`);
    if (scene.locked) out.push(`added scene "${scene.name}" cannot be locked`);
  }
  if (JSON.stringify(template.editable) !== JSON.stringify(story.editable)) out.push('story edit policy is defined by the template');
  return [...new Set(out)];
}
