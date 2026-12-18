import type { StoryDocumentInput } from '../domain/story-document.schema.js';
import type { SceneType } from '../domain/story-document.schema.js';
import type { DesignDocumentInput } from '../domain/design-document.schema.js';

type Scene = StoryDocumentInput['scenes'][number];
type Block = Scene['blocks'][number];

export type StoryCopy = {
  /** Field shown as the opening headline (names, honoree, event name). */
  headline: string[];
  eyebrow: string;
  people?: { role: string; field: string; bio?: string }[];
  storyTitle?: string;
  storyText?: string;
  milestones?: { date: string; title: string; text?: string }[];
  schedule?: { date: string; title: string; text?: string }[];
  /** Field keys for the details card, in order. */
  details: string[];
  venueField?: string;
  closing?: string;
  signature?: string;
  gift?: string;
};

type Look = {
  /** Background of light scenes and dark scenes. */
  light: string;
  dark: string;
  accent: string;
  /** Scene enter transition that matches the category's motion identity. */
  enter: 'fade' | 'slide-up' | 'curtain' | 'iris' | 'page-turn' | 'zoom-through' | 'ink-bleed';
  ornament?: string;
};

/**
 * Builds the default storytelling sequence for a template from its category
 * outline, sharing tokens and fields with the card so a change to a name or
 * date shows up in both.
 */
export function buildStory(card: DesignDocumentInput, outline: string[], copy: StoryCopy, look: Look): StoryDocumentInput {
  const fields = card.fields ?? [];
  const has = (k: string) => fields.some((f) => f.key === k);
  const value = (k: string) => fields.find((f) => f.key === k)?.defaultValue ?? '';
  const scenes: Scene[] = [];
  let n = 0;
  const dark = (i: number) => i % 2 === 0;

  const scene = (type: SceneType, name: string, layout: string, blocks: Block[], opts: Partial<Scene> = {}): Scene => {
    const isDark = opts.tone ? opts.tone === 'light' : dark(n);
    n++;
    return {
      id: `s-${type}`,
      type,
      name,
      layout,
      background: { type: 'solid', color: isDark ? look.dark : look.light },
      tone: isDark ? 'light' : 'dark',
      blocks,
      transition: { enter: look.enter, durationMs: 1000, easing: 'expo-out' },
      scroll: { mode: 'flow', length: 1, parallax: 0.3, snap: false },
      timeline: [],
      locked: type === 'opening' || type === 'rsvp',
      ...opts,
    };
  };

  for (const type of outline as SceneType[]) {
    switch (type) {
      case 'opening': {
        const blocks: Block[] = [{ id: 'eyebrow', type: 'text', variant: 'eyebrow', text: copy.eyebrow, reveal: 'fade', depth: 0, align: 'center' }];
        copy.headline.forEach((k, i) => {
          if (i > 0) blocks.push({ id: `amp-${i}`, type: 'text', variant: 'heading', text: '&', fontToken: 'display', color: look.accent, reveal: 'fade', depth: 0.2, align: 'center' });
          blocks.push({ id: `headline-${i}`, type: 'text', variant: 'display', text: value(k), fieldKey: k, fontToken: 'display', reveal: 'stagger-letters', depth: 0.4, align: 'center' });
        });
        if (has('date')) blocks.push({ id: 'date', type: 'text', variant: 'body', text: value('date'), fieldKey: 'date', reveal: 'rise', depth: 0, align: 'center' });
        if (look.ornament) blocks.unshift({ id: 'orn', type: 'decor', assetId: look.ornament, recolor: { ink: look.accent, accent: look.accent }, reveal: 'blur-in', depth: -0.4 });
        scenes.push(
          scene('opening', 'Mở đầu', 'centered-title', blocks, {
            scroll: { mode: 'pinned', length: 1.6, parallax: 0.5, snap: false },
            timeline: [
              { target: 'headline-0', property: 'y', easing: 'ease-in-out', keyframes: [{ at: 0, value: 0 }, { at: 1, value: -60 }] },
              { target: 'background', property: 'scale', easing: 'ease-in-out', keyframes: [{ at: 0, value: 1 }, { at: 1, value: 1.08 }] },
            ],
          }),
        );
        break;
      }
      case 'envelope':
        scenes.push(scene('envelope', 'Mở phong bì', 'envelope-3d', [{ id: 'hint', type: 'text', variant: 'eyebrow', text: 'Chạm để mở thiệp', reveal: 'fade', depth: 0, align: 'center' }], { scroll: { mode: 'pinned', length: 2, parallax: 0, snap: true } }));
        break;
      case 'couple':
      case 'introduction': {
        const people = (copy.people ?? []).filter((p) => has(p.field));
        if (!people.length) break;
        scenes.push(
          scene(
            type,
            type === 'couple' ? 'Cô dâu & chú rể' : 'Giới thiệu',
            people.length > 1 ? 'split-portraits' : 'portrait-left',
            people.map((p, i) => ({ id: `person-${i}`, type: 'person' as const, role: p.role, nameFieldKey: p.field, name: value(p.field), bio: p.bio, image: { assetId: null, alt: p.role, focalPoint: [0.5, 0.4] as [number, number] }, reveal: 'rise' as const, depth: i ? 0.2 : 0 })),
          ),
        );
        break;
      }
      case 'story':
        scenes.push(
          scene('story', 'Câu chuyện', 'text-image', [
            { id: 'title', type: 'text', variant: 'heading', text: copy.storyTitle ?? 'Câu chuyện của chúng tôi', fontToken: 'display', reveal: 'mask-wipe', depth: 0, align: 'left' },
            { id: 'body', type: 'text', variant: 'body', text: copy.storyText ?? 'Viết vài dòng về hành trình đã đưa mọi người đến ngày hôm nay.', reveal: 'fade', depth: 0, align: 'left' },
            { id: 'image', type: 'image', image: { assetId: null, alt: 'Ảnh kỷ niệm', focalPoint: [0.5, 0.5] }, shape: 'arch', reveal: 'clip-circle', depth: 0.3 },
          ]),
        );
        break;
      case 'timeline':
        scenes.push(
          scene('timeline', 'Dấu mốc', 'vertical-line', [
            { id: 'title', type: 'text', variant: 'heading', text: 'Những dấu mốc', fontToken: 'display', reveal: 'fade', depth: 0, align: 'center' },
            { id: 'items', type: 'timeline', items: (copy.milestones ?? [{ date: '', title: 'Ngày đầu tiên' }]).map((m, i) => ({ id: `m${i}`, ...m })), reveal: 'rise', depth: 0 },
          ]),
        );
        break;
      case 'gallery':
        scenes.push(
          scene('gallery', 'Khoảnh khắc', 'masonry', [
            { id: 'title', type: 'text', variant: 'heading', text: 'Khoảnh khắc', fontToken: 'display', reveal: 'fade', depth: 0, align: 'center' },
            { id: 'photos', type: 'gallery', layout: 'masonry', images: Array.from({ length: 6 }, (_, i) => ({ assetId: null, alt: `Ảnh ${i + 1}`, focalPoint: [0.5, 0.5] as [number, number] })), reveal: 'rise', depth: 0.1 },
          ]),
        );
        break;
      case 'details':
        scenes.push(
          scene('details', 'Thông tin', 'card-center', [
            { id: 'title', type: 'text', variant: 'heading', text: 'Thông tin buổi tiệc', fontToken: 'display', reveal: 'fade', depth: 0, align: 'center' },
            { id: 'card', type: 'event-details', fieldKeys: copy.details.filter(has), style: 'card', reveal: 'rise', depth: 0 },
          ]),
        );
        break;
      case 'schedule':
        scenes.push(
          scene('schedule', 'Chương trình', 'vertical-line', [
            { id: 'title', type: 'text', variant: 'heading', text: 'Chương trình', fontToken: 'display', reveal: 'fade', depth: 0, align: 'center' },
            { id: 'items', type: 'timeline', items: (copy.schedule ?? []).map((m, i) => ({ id: `p${i}`, ...m })), reveal: 'rise', depth: 0 },
          ]),
        );
        break;
      case 'location':
        scenes.push(
          scene('location', 'Địa điểm', 'map-split', [
            { id: 'title', type: 'text', variant: 'heading', text: 'Địa điểm', fontToken: 'display', reveal: 'fade', depth: 0, align: 'left' },
            ...(copy.venueField && has(copy.venueField) ? [{ id: 'venue', type: 'text' as const, variant: 'body' as const, text: value(copy.venueField), fieldKey: copy.venueField, reveal: 'fade' as const, depth: 0, align: 'left' as const }] : []),
            { id: 'map', type: 'map', venueIndex: 0, style: 'minimal', reveal: 'fade', depth: 0 },
          ]),
        );
        break;
      case 'countdown':
        if (has('event_at')) scenes.push(scene('countdown', 'Đếm ngược', 'big-numbers', [{ id: 'count', type: 'countdown', targetFieldKey: 'event_at', reveal: 'stagger-letters', depth: 0 }]));
        break;
      case 'gift':
        scenes.push(
          scene('gift', 'Gửi quà', 'card-center', [
            { id: 'title', type: 'text', variant: 'heading', text: 'Hộp mừng', fontToken: 'display', reveal: 'fade', depth: 0, align: 'center' },
            { id: 'note', type: 'text', variant: 'body', text: copy.gift ?? 'Sự hiện diện của bạn là món quà ý nghĩa nhất. Nếu muốn gửi lời chúc từ xa, bạn có thể dùng mã bên dưới.', reveal: 'fade', depth: 0, align: 'center' },
            { id: 'qr', type: 'qr-gift', label: 'Mã QR chuyển khoản', image: { assetId: null, alt: 'Mã QR', focalPoint: [0.5, 0.5] }, accountText: '', reveal: 'rise', depth: 0 },
          ]),
        );
        break;
      case 'rsvp':
        scenes.push(scene('rsvp', 'Xác nhận tham dự', 'form-center', [{ id: 'form', type: 'rsvp', heading: 'Bạn sẽ đến chứ?', reveal: 'rise', depth: 0 }]));
        break;
      case 'closing':
        scenes.push(
          scene('closing', 'Lời cảm ơn', 'centered-title', [
            { id: 'quote', type: 'text', variant: 'quote', text: copy.closing ?? 'Cảm ơn bạn đã là một phần của ngày đặc biệt này.', fontToken: 'display', reveal: 'stagger-words', depth: 0, align: 'center' },
            ...(copy.signature ? [{ id: 'sign', type: 'text' as const, variant: 'signature' as const, text: copy.signature, reveal: 'fade' as const, depth: 0, align: 'center' as const }] : []),
          ]),
        );
        break;
      default:
        break;
    }
  }

  // Always end with a thank-you when the outline has no closing.
  if (!scenes.some((s) => s.type === 'closing')) {
    scenes.push(scene('closing', 'Lời cảm ơn', 'centered-title', [{ id: 'quote', type: 'text', variant: 'quote', text: copy.closing ?? 'Hẹn gặp bạn!', fontToken: 'display', reveal: 'stagger-words', depth: 0, align: 'center' }]));
  }

  return {
    schemaVersion: 1,
    kind: 'story',
    tokens: card.tokens,
    fields,
    scenes,
    editable: { addScenes: true, allowedSceneTypes: ['story', 'timeline', 'gallery', 'schedule', 'location', 'countdown', 'gift', 'custom', 'closing', 'introduction', 'couple', 'details'], maxScenes: 20, reorder: true },
  };
}
