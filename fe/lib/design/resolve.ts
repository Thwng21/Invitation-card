import type { DesignTokens, Fill, FontRef } from "@/lib/domain/common.schema";

export const PT_TO_MM = 0.352778;

/** Resolve `token:name` to its hex value; literal colours pass through. */
export function resolveColor(color: string | undefined, tokens: DesignTokens, fallback = "#1d1a16"): string {
  if (!color) return fallback;
  if (color.startsWith("token:")) return tokens.colors[color.slice(6)] ?? fallback;
  return color;
}

export type AssetMap = Record<string, string>;

export function resolveAsset(assetId: string | null | undefined, assets: AssetMap): string | null {
  if (!assetId) return null;
  return assets[assetId] ?? (assetId.startsWith("http") || assetId.startsWith("/") ? assetId : null);
}

export function fillToCss(fill: Fill, tokens: DesignTokens, assets: AssetMap): React.CSSProperties {
  switch (fill.type) {
    case "none":
      return {};
    case "solid":
      return { backgroundColor: resolveColor(fill.color, tokens) };
    case "linear-gradient":
      return {
        backgroundImage: `linear-gradient(${fill.angle}deg, ${fill.stops.map((s) => `${resolveColor(s.color, tokens)} ${s.offset * 100}%`).join(", ")})`,
      };
    case "radial-gradient":
      return {
        backgroundImage: `radial-gradient(circle at ${fill.center[0] * 100}% ${fill.center[1] * 100}%, ${fill.stops.map((s) => `${resolveColor(s.color, tokens)} ${s.offset * 100}%`).join(", ")})`,
      };
    case "image": {
      const url = resolveAsset(fill.assetId, assets);
      if (!url) return {};
      return {
        backgroundImage: `${fill.tint ? `linear-gradient(${resolveColor(fill.tint, tokens)}55, ${resolveColor(fill.tint, tokens)}55), ` : ""}url("${url}")`,
        backgroundSize: fill.fit === "tile" ? "auto" : fill.fit,
        backgroundRepeat: fill.fit === "tile" ? "repeat" : "no-repeat",
        backgroundPosition: "center",
        opacity: fill.opacity,
      };
    }
  }
}

export function resolveFont(
  style: { fontToken?: string; fontFamily?: string; fontWeight?: number; fontStyle?: "normal" | "italic" },
  tokens: DesignTokens,
): FontRef {
  const base = style.fontToken ? tokens.fonts[style.fontToken] : undefined;
  return {
    family: style.fontFamily ?? base?.family ?? "Be Vietnam Pro",
    weight: style.fontWeight ?? base?.weight ?? 400,
    style: style.fontStyle ?? base?.style ?? "normal",
  };
}

export function fontStack(family: string): string {
  const generic = /mono/i.test(family) ? "monospace" : /sans|grotesk|inter|vietnam|syne|unbounded|fredoka|bricolage/i.test(family) ? "sans-serif" : "serif";
  return `"${family}", ${generic}`;
}

/** Replace {{guest.salutation}}-style placeholders with personalisation values. */
export function interpolate(text: string, vars?: Record<string, string>): string {
  if (!vars) return text;
  return text.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, k: string) => vars[k] ?? m);
}

/** Collect every (family, weight, style) used, for font loading. */
export function collectFonts(tokens: DesignTokens, extra: FontRef[] = []): FontRef[] {
  const all = [...Object.values(tokens.fonts), ...extra];
  const seen = new Map<string, FontRef>();
  for (const f of all) seen.set(`${f.family}|${f.weight}|${f.style}`, f);
  return [...seen.values()];
}
