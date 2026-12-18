"use client";

import { forwardRef, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { DesignDocument, Layer, Page } from "@/lib/domain/design-document.schema";
import type { DesignTokens } from "@/lib/domain/common.schema";
import { collectFonts, fillToCss, fontStack, interpolate, PT_TO_MM, resolveAsset, resolveColor, resolveFont, type AssetMap } from "@/lib/design/resolve";
import { useDesignFonts } from "./FontLoader";
import { getOrnament, OrnamentSvg, type OrnamentColors } from "./ornaments";

export type DesignCanvasProps = {
  doc: DesignDocument;
  pageIndex?: number;
  assets?: AssetMap;
  /** Personalisation values for {{placeholders}} (e.g. guest.salutation). */
  vars?: Record<string, string>;
  /** Draw the bleed area around the trim box (print export). */
  withBleed?: boolean;
  /** Show a placeholder in empty photo slots (editor & previews). */
  showPlaceholders?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Rendered above the layers, in the same coordinate space (editor overlays). */
  overlay?: ReactNode;
  /** Hide layers by id (editor: while inline-editing text). */
  hiddenLayerIds?: string[];
};

/**
 * Renders one page of a DesignDocument with HTML/CSS. Geometry is expressed in
 * percentages of the page and type in container-query units, so the same
 * markup renders identically at any size: a thumbnail, the editor, or a
 * 300-DPI export. The page is a CSS size container.
 */
export const DesignCanvas = forwardRef<HTMLDivElement, DesignCanvasProps>(function DesignCanvas(
  { doc, pageIndex = 0, assets = {}, vars, withBleed = false, showPlaceholders = true, className, style, overlay, hiddenLayerIds },
  ref,
) {
  const page = doc.pages[pageIndex] ?? doc.pages[0];
  const { canvas, tokens } = doc;
  useDesignFonts(collectFonts(tokens, page.layers.flatMap((l) => (l.type === "text" ? [resolveFont(l.style, tokens)] : []))));

  const bleed = withBleed ? canvas.bleed : 0;
  const totalW = canvas.width + bleed * 2;
  const totalH = canvas.height + bleed * 2;
  const hidden = new Set(hiddenLayerIds);
  // Unset placeholders fall back to the field's sample value ("Quý khách").
  const allVars = { ...Object.fromEntries((doc.fields ?? []).filter((f) => f.defaultValue != null).map((f) => [f.key, f.defaultValue!])), ...vars };

  return (
    <div
      ref={ref}
      className={className}
      data-design-page={page.id}
      style={{
        position: "relative",
        aspectRatio: `${totalW} / ${totalH}`,
        containerType: "inline-size",
        overflow: "hidden",
        ...fillToCss(page.background, tokens, assets),
        ...style,
      }}
    >
      <div style={{ position: "absolute", left: `${(bleed / totalW) * 100}%`, top: `${(bleed / totalH) * 100}%`, width: `${(canvas.width / totalW) * 100}%`, height: `${(canvas.height / totalH) * 100}%` }}>
        {page.layers.map((layer) =>
          layer.visible && layer.type !== "group" && !hidden.has(layer.id) ? (
            <LayerView key={layer.id} layer={layer} doc={doc} page={page} assets={assets} vars={allVars} totalW={totalW} showPlaceholders={showPlaceholders} />
          ) : null,
        )}
        {overlay}
      </div>
    </div>
  );
});

function box(layer: Layer, doc: DesignDocument): CSSProperties {
  const { width, height } = doc.canvas;
  return {
    position: "absolute",
    left: `${(layer.x / width) * 100}%`,
    top: `${(layer.y / height) * 100}%`,
    width: `${(layer.width / width) * 100}%`,
    height: `${(layer.height / height) * 100}%`,
    transform: layer.rotation ? `rotate(${layer.rotation}deg)` : undefined,
    opacity: layer.opacity,
    mixBlendMode: layer.blendMode === "normal" ? undefined : layer.blendMode,
  };
}

/** mm → container-query width units (the page container is the full bleed box). */
const cqw = (mm: number, totalW: number) => `${(mm / totalW) * 100}cqw`;

function LayerView({ layer, doc, page, assets, vars, totalW, showPlaceholders }: { layer: Layer; doc: DesignDocument; page: Page; assets: AssetMap; vars?: Record<string, string>; totalW: number; showPlaceholders: boolean }) {
  const { tokens } = doc;
  const common = { "data-layer-id": layer.id, style: box(layer, doc) } as const;

  switch (layer.type) {
    case "text":
      return <TextLayerView layer={layer} tokens={tokens} vars={vars} totalW={totalW} common={common} />;

    case "image": {
      const url = resolveAsset(layer.assetId, assets);
      const radius = maskRadius(layer, doc);
      const maskStyle: CSSProperties =
        layer.mask.shape === "svg"
          ? { maskImage: `url("${resolveAsset(layer.mask.assetId, assets)}")`, maskSize: "100% 100%", WebkitMaskImage: `url("${resolveAsset(layer.mask.assetId, assets)}")`, WebkitMaskSize: "100% 100%" }
          : { borderRadius: radius };
      return (
        <div {...common} style={{ ...common.style, overflow: "hidden", ...maskStyle }}>
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt=""
              draggable={false}
              crossOrigin="anonymous"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: `${layer.crop.offsetX * 100}% ${layer.crop.offsetY * 100}%`,
                transform: `scale(${layer.crop.scale}) rotate(${layer.crop.rotation}deg)${layer.crop.flipX ? " scaleX(-1)" : ""}`,
                transformOrigin: `${layer.crop.offsetX * 100}% ${layer.crop.offsetY * 100}%`,
                filter: PHOTO_FILTERS[layer.filter],
              }}
            />
          ) : showPlaceholders ? (
            <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center", background: `repeating-linear-gradient(135deg, ${resolveColor("token:paper", tokens, "#efe8dc")}, ${resolveColor("token:paper", tokens, "#efe8dc")} 6px, #00000008 6px, #00000008 12px)`, color: "#8c7b6b", fontSize: cqw(3.2, totalW), fontFamily: "var(--font-sans)", letterSpacing: "0.12em", textTransform: "uppercase", textAlign: "center" }}>
              {layer.placeholder ?? "Ảnh"}
            </div>
          ) : null}
          {layer.frameAssetId ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={resolveAsset(layer.frameAssetId, assets) ?? ""} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
          ) : null}
        </div>
      );
    }

    case "shape": {
      const stroke = layer.stroke ? `${(layer.stroke.width / doc.canvas.width) * 100}cqw solid ${resolveColor(layer.stroke.color, tokens)}` : undefined;
      if (layer.shape === "line") {
        return <div {...common}><div style={{ position: "absolute", top: "50%", left: 0, right: 0, borderTop: stroke ?? `1px solid ${resolveColor("token:ink", tokens)}` }} /></div>;
      }
      if (layer.shape === "polygon") {
        const n = layer.sides ?? 6;
        const pts = Array.from({ length: n }, (_, i) => {
          const a = (i / n) * Math.PI * 2 - Math.PI / 2;
          return `${50 + Math.cos(a) * 50},${50 + Math.sin(a) * 50}`;
        }).join(" ");
        const fill = layer.fill.type === "solid" ? resolveColor(layer.fill.color, tokens) : "none";
        return (
          <div {...common}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ width: "100%", height: "100%" }}>
              <polygon points={pts} fill={fill} stroke={layer.stroke ? resolveColor(layer.stroke.color, tokens) : "none"} strokeWidth={layer.stroke ? 1 : 0} vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
        );
      }
      return (
        <div
          {...common}
          style={{
            ...common.style,
            ...fillToCss(layer.fill, tokens, assets),
            border: stroke,
            borderRadius: layer.shape === "ellipse" ? "50%" : cqw(layer.cornerRadius, totalW),
          }}
        />
      );
    }

    case "decor": {
      const ornament = getOrnament(layer.assetId);
      if (ornament) {
        const base: OrnamentColors = {
          ink: resolveColor(layer.recolor?.ink ?? "token:ink", tokens, firstColor(tokens)),
          accent: resolveColor(layer.recolor?.accent ?? "token:accent", tokens, secondColor(tokens)),
          fill: resolveColor(layer.recolor?.fill ?? "token:paper", tokens, "#f6f1e7"),
        };
        const foil = FOIL[layer.finish];
        const gid = `foil-${page.id}-${layer.id}`;
        const colors = foil ? { ink: `url(#${gid})`, accent: `url(#${gid})`, fill: base.fill } : base;
        return (
          <div {...common} style={{ ...common.style, filter: layer.finish === "emboss" ? "drop-shadow(0.4px 0.6px 0 rgba(255,255,255,.7)) drop-shadow(-0.4px -0.5px 0 rgba(0,0,0,.18))" : layer.finish === "deboss" ? "drop-shadow(-0.4px -0.6px 0 rgba(255,255,255,.7)) drop-shadow(0.4px 0.5px 0 rgba(0,0,0,.2))" : undefined }}>
            <svg viewBox={ornament.viewBox} preserveAspectRatio="xMidYMid meet" style={{ width: "100%", height: "100%", overflow: "visible" }} aria-hidden>
              {foil ? (
                <defs>
                  <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
                    {foil.map((c, i) => <stop key={i} offset={`${(i / (foil.length - 1)) * 100}%`} stopColor={c} />)}
                  </linearGradient>
                </defs>
              ) : null}
              {ornament.draw(colors)}
            </svg>
          </div>
        );
      }
      const url = resolveAsset(layer.assetId, assets);
      // eslint-disable-next-line @next/next/no-img-element
      return url ? <img {...common} src={url} alt="" draggable={false} crossOrigin="anonymous" style={{ ...common.style, objectFit: "contain" }} /> : null;
    }

    default:
      return null;
  }
}

function TextLayerView({ layer, tokens, vars, totalW, common }: { layer: Extract<Layer, { type: "text" }>; tokens: DesignTokens; vars?: Record<string, string>; totalW: number; common: { "data-layer-id": string; style: CSSProperties } }) {
  const font = resolveFont(layer.style, tokens);
  const inner = useRef<HTMLDivElement>(null);
  const outer = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  const text = interpolate(layer.text, vars);
  const fontSizeMm = layer.style.fontSize * PT_TO_MM;

  // Shrink-to-fit: scale the type down until the text fits its box.
  useLayoutEffect(() => {
    if (layer.autoFit !== "shrink" || layer.path) return;
    const o = outer.current, i = inner.current;
    if (!o || !i) return;
    const measure = () => {
      i.style.fontSize = cqw(fontSizeMm, totalW);
      const ratio = Math.min(1, o.clientHeight / Math.max(1, i.scrollHeight), o.clientWidth / Math.max(1, i.scrollWidth));
      setFit(ratio < 0.999 ? Math.max(0.4, ratio * 0.98) : 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    return () => ro.disconnect();
  }, [text, fontSizeMm, totalW, layer.autoFit, layer.path, font.family, font.weight]);

  const typo: CSSProperties = {
    fontFamily: fontStack(font.family),
    fontWeight: font.weight,
    fontStyle: font.style,
    fontSize: cqw(fontSizeMm * fit, totalW),
    lineHeight: layer.style.lineHeight,
    letterSpacing: `${layer.style.letterSpacing}em`,
    color: resolveColor(layer.style.color, tokens),
    textAlign: layer.style.textAlign,
    textTransform: layer.style.textTransform,
    fontFeatureSettings: layer.style.fontFeatures.length ? layer.style.fontFeatures.map((f) => `"${f}"`).join(", ") : undefined,
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
  };

  if (layer.path) {
    const r = 50;
    return (
      <div {...common}>
        <svg viewBox="0 0 100 100" style={{ width: "100%", height: "100%", overflow: "visible" }}>
          <defs>
            <path id={`p-${layer.id}`} d={layer.path.type === "circle" ? `M50 ${50 + r * 0.9} a${r * 0.9} ${r * 0.9} 0 1 1 0.01 0` : `M5 70 Q50 ${70 - layer.path.radius} 95 70`} />
          </defs>
          <text style={{ ...typo, fontSize: undefined }} fontSize={(fontSizeMm / (layer.width || 1)) * 100} fill={resolveColor(layer.style.color, tokens)} textAnchor="middle">
            <textPath href={`#p-${layer.id}`} startOffset="50%">{text}</textPath>
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div {...common} ref={outer} style={{ ...common.style, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div ref={inner} style={{ ...typo, width: "100%" }}>
        {text}
      </div>
    </div>
  );
}

function maskRadius(layer: Extract<Layer, { type: "image" }>, doc: DesignDocument): string | undefined {
  const m = layer.mask;
  if (m.shape === "ellipse") return "50%";
  if (m.shape === "arch") {
    const ry = ((layer.width / 2) / layer.height) * 100;
    return `50% 50% 0 0 / ${ry}% ${ry}% 0 0`;
  }
  if (m.shape === "rect" && m.radius > 0) return `${(m.radius / doc.canvas.width) * 100}cqw`;
  return undefined;
}

const PHOTO_FILTERS: Record<string, string | undefined> = {
  none: undefined,
  mono: "grayscale(1) contrast(1.05)",
  warm: "sepia(.18) saturate(1.12) brightness(1.02)",
  film: "contrast(1.08) saturate(.82) sepia(.12)",
  sepia: "sepia(.7) contrast(1.02)",
  duotone: "grayscale(1) sepia(.35) hue-rotate(-12deg) contrast(1.1)",
};

const FOIL: Record<string, string[] | undefined> = {
  "gold-foil": ["#8a6a32", "#e9d29a", "#b08d57", "#f6e7bf", "#8a6a32"],
  "silver-foil": ["#7c7f86", "#e7e9ee", "#a3a7ad", "#f7f8fa", "#7c7f86"],
  "rose-foil": ["#9a5b55", "#f1c7bb", "#b7776d", "#f9ddd4", "#9a5b55"],
};

function firstColor(t: DesignTokens) {
  return t.colors.ink ?? Object.values(t.colors)[0] ?? "#1d1a16";
}
function secondColor(t: DesignTokens) {
  return t.colors.accent ?? firstColor(t);
}
