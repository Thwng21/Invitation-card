"use client";

import { useEffect } from "react";
import type { FontRef } from "@/lib/domain/common.schema";

const loaded = new Set<string>();

/** Families served by next/font in the root layout; never fetched again. */
const BUILT_IN = new Set(["Fraunces", "Be Vietnam Pro", "Cormorant Garamond"]);

/**
 * Loads Google Fonts used by a design (one stylesheet per family, so an
 * unavailable style cannot break the others). Fonts include the Vietnamese
 * subset; `display=swap` keeps text visible while loading.
 */
export function useDesignFonts(fonts: FontRef[]) {
  const key = fonts.map((f) => `${f.family}|${f.weight}|${f.style}`).sort().join(",");
  useEffect(() => {
    const byFamily = new Map<string, Set<string>>();
    for (const f of fonts) {
      if (BUILT_IN.has(f.family)) continue;
      const set = byFamily.get(f.family) ?? new Set<string>();
      set.add(`${f.style === "italic" ? 1 : 0},${f.weight}`);
      byFamily.set(f.family, set);
    }
    for (const [family, variants] of byFamily) {
      const tuples = [...variants].sort();
      const hasItalic = tuples.some((t) => t.startsWith("1"));
      const spec = hasItalic ? `ital,wght@${tuples.join(";")}` : `wght@${tuples.map((t) => t.split(",")[1]).join(";")}`;
      const href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, "+")}:${spec}&display=swap&subset=vietnamese`;
      if (loaded.has(href)) continue;
      loaded.add(href);
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.crossOrigin = "anonymous";
      document.head.appendChild(link);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

/** Wait until the design's fonts are ready (used before export). */
export async function fontsReady(): Promise<void> {
  if (typeof document !== "undefined" && "fonts" in document) await document.fonts.ready;
}
