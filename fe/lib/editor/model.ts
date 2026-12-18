import type { DesignDocument, Layer } from "@/lib/domain/design-document.schema";
import type { StoryDocument } from "@/lib/domain/story-document.schema";
import type { Experience3D } from "@/lib/domain/experience.schema";

/** Everything the customer edits, saved together. */
export type Work = { card: DesignDocument; story: StoryDocument | null; experience: Experience3D | null };

export type EditorDesign = {
  id: string;
  title: string;
  status: "DRAFT" | "FINAL" | "ARCHIVED";
  revision: number;
  document: DesignDocument;
  story: StoryDocument | null;
  experience: Experience3D | null;
  assets: Record<string, string>;
  updatedAt: string;
  template: {
    id: string;
    slug: string;
    name: string;
    supportsStory: boolean;
    supports3D: boolean;
    category: { slug: string; name: string };
    version: number;
    design: DesignDocument;
    story: StoryDocument | null;
    experience: Experience3D | null;
  };
  invitations: { id: string; slug: string; status: string }[];
  /** Paid digital licence for this design (online sending unlocked). */
  license: { id: string; grantedAt: string } | null;
  /** A paid print order exists for this design. */
  hasPrintOrder: boolean;
};

export type LayerProp = "content" | "position" | "size" | "rotation" | "opacity" | "visibility" | "remove";

/** Template layers follow their edit policy; layers the customer added are fully theirs. */
export function can(layer: Layer, prop: LayerProp): boolean {
  if (layer.origin === "user") return true;
  return Boolean(layer.editable[prop]);
}

export function isSelectable(layer: Layer): boolean {
  if (layer.origin === "user") return true;
  const e = layer.editable;
  return e.content || e.position || e.size || e.rotation || e.opacity || e.visibility || e.remove || Boolean(e.style && (e.style.colors !== "none" || e.style.fontSize || e.style.fonts !== "none"));
}

export function fieldValue(work: Work, key: string): string {
  return work.card.fields.find((f) => f.key === key)?.defaultValue ?? "";
}

/**
 * Writes a field value everywhere it is used: the field itself (card and
 * story), every card text layer bound to it, and every story block bound to it.
 */
export function applyField(work: Work, key: string, value: string): Work {
  const setField = <T extends { key: string; defaultValue?: string }>(fields: T[]) => fields.map((f) => (f.key === key ? { ...f, defaultValue: value } : f));
  const card: DesignDocument = {
    ...work.card,
    fields: setField(work.card.fields),
    pages: work.card.pages.map((p) => ({ ...p, layers: p.layers.map((l) => (l.type === "text" && l.fieldKey === key ? { ...l, text: value } : l)) })),
  };
  const story: StoryDocument | null = work.story
    ? {
        ...work.story,
        fields: setField(work.story.fields),
        scenes: work.story.scenes.map((s) => ({
          ...s,
          blocks: s.blocks.map((b) => {
            if (b.type === "text" && b.fieldKey === key) return { ...b, text: value };
            if (b.type === "person" && b.nameFieldKey === key) return { ...b, name: value };
            return b;
          }),
        })),
      }
    : null;
  return { ...work, card, story };
}

export function updateLayer(work: Work, pageIndex: number, id: string, patch: (l: Layer) => Layer): Work {
  return {
    ...work,
    card: { ...work.card, pages: work.card.pages.map((p, i) => (i === pageIndex ? { ...p, layers: p.layers.map((l) => (l.id === id ? patch(l) : l)) } : p)) },
  };
}

export function removeLayer(work: Work, pageIndex: number, id: string): Work {
  return { ...work, card: { ...work.card, pages: work.card.pages.map((p, i) => (i === pageIndex ? { ...p, layers: p.layers.filter((l) => l.id !== id) } : p)) } };
}

export function addLayer(work: Work, pageIndex: number, layer: Layer): Work {
  return { ...work, card: { ...work.card, pages: work.card.pages.map((p, i) => (i === pageIndex ? { ...p, layers: [...p.layers, layer] } : p)) } };
}

export function userLayerCount(doc: DesignDocument, template: DesignDocument): number {
  const tpl = new Set(template.pages.flatMap((p) => p.layers.map((l) => l.id)));
  return doc.pages.reduce((n, p) => n + p.layers.filter((l) => !tpl.has(l.id)).length, 0);
}

export function newId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}

/** Applies a curated palette (or a free colour edit) to card and story together. */
export function applyColors(work: Work, colors: Record<string, string>): Work {
  return {
    ...work,
    card: { ...work.card, tokens: { ...work.card.tokens, colors } },
    story: work.story ? { ...work.story, tokens: { ...work.story.tokens, colors } } : null,
  };
}

export function applyFont(work: Work, token: string, family: string): Work {
  const set = <T extends { fonts: Record<string, { family: string; weight: number; style: "normal" | "italic" }> }>(t: T): T => ({ ...t, fonts: { ...t.fonts, [token]: { ...t.fonts[token], family } } });
  return { ...work, card: { ...work.card, tokens: set(work.card.tokens) }, story: work.story ? { ...work.story, tokens: set(work.story.tokens) } : null };
}

/* ───────────── history ───────────── */

export type History = { past: Work[]; present: Work; future: Work[] };

export function commit(h: History, next: Work, coalesce = false): History {
  if (next === h.present) return h;
  // Typing in a field coalesces into one undo step.
  const past = coalesce && h.past.length ? h.past : [...h.past, h.present].slice(-80);
  return { past, present: next, future: [] };
}

export function undo(h: History): History {
  if (!h.past.length) return h;
  return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] };
}

export function redo(h: History): History {
  if (!h.future.length) return h;
  return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) };
}
