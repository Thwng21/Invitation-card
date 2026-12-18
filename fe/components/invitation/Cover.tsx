"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { toPng } from "html-to-image";
import type { DesignDocument } from "@/lib/domain/design-document.schema";
import type { Experience3D } from "@/lib/domain/experience.schema";
import { DesignCanvas } from "@/components/design/DesignCanvas";
import { fontsReady } from "@/components/design/FontLoader";
import { canRender3D } from "@/components/three/paper";
import { fontStack } from "@/lib/design/resolve";

const EnvelopeScene = dynamic(() => import("@/components/three/EnvelopeScene").then((m) => m.EnvelopeScene), { ssr: false });

/**
 * Full-screen opening: a sealed 3D envelope addressed to the guest. Tapping
 * breaks the seal, the flap opens, the card slides out towards the viewer,
 * then the cover dissolves into the scrolling invitation.
 */
export function Cover({ doc, experience, assets, vars, salutation, title, onOpen, onOpened }: { doc: DesignDocument; experience: Experience3D | null; assets: Record<string, string>; vars: Record<string, string>; salutation: string | null; title: string; onOpen?: () => void; onOpened: () => void }) {
  const source = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [image, setImage] = useState<string | null>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [opening, setOpening] = useState(false);

  useEffect(() => setSupported(canRender3D()), []);
  useEffect(() => {
    let alive = true;
    if (supported === false) return;
    (async () => {
      await fontsReady();
      await new Promise((r) => setTimeout(r, 200));
      if (!source.current) return;
      const png = await toPng(source.current, { pixelRatio: 2, cacheBust: true }).catch(() => null);
      if (alive) setImage(png);
    })();
    return () => {
      alive = false;
    };
  }, [supported, doc]);

  const open = () => {
    if (opening) return;
    setOpening(true);
    onOpen?.();
    const tl = gsap.timeline({ onComplete: onOpened });
    tl.to(progress, { current: 1, duration: supported ? 2.6 : 0.2, ease: "power2.inOut" });
    tl.to(root.current, { opacity: 0, scale: 1.08, filter: "blur(6px)", duration: 0.9, ease: "power2.in" }, "-=0.35");
  };

  const env = experience?.envelope;
  const colors = doc.tokens.colors;
  const accent = colors.accent ?? "#b08d57";
  const ink = colors.ink ?? "#2e2a26";
  const display = doc.tokens.fonts.display?.family ?? doc.tokens.fonts.script?.family ?? "Cormorant Garamond";
  const look = {
    envelope: env?.color ?? "#e9dfcf",
    liner: { base: ink, line: accent, accent: colors.paper ?? "#f6f1e7" },
    seal: env?.seal.type === "none" ? (env?.color ?? accent) : (env?.seal.color ?? accent),
    cardPaper: experience?.paper.color ?? colors.paper ?? "#fbf7ef",
    cardImage: image ?? undefined,
    cardAspect: doc.canvas.width / doc.canvas.height,
  };
  const dark = isDark(experience?.ambient?.sky[0] ?? "#ffffff");

  return (
    <div ref={root} className="fixed inset-0 z-40 flex flex-col items-center justify-between overflow-hidden pb-10 pt-20" style={{ color: legibleOn(dark ? "#f6f1e7" : ink, experience?.ambient?.sky[0] ?? "#ffffff", 4) }}>
      <div aria-hidden className="pointer-events-none fixed -left-[10000px] top-0 w-[900px]">
        <DesignCanvas ref={source} doc={doc} assets={assets} vars={vars} showPlaceholders={false} />
      </div>

      <header className="relative z-10 px-6 text-center">
        <p className="text-[0.7rem] uppercase tracking-[0.35em] opacity-70">Trân trọng kính mời</p>
        <p className="mt-3 text-3xl leading-tight md:text-4xl" style={{ fontFamily: fontStack(display) }}>{salutation ?? title}</p>
      </header>

      <div className="absolute inset-0">
        {supported && image ? (
          <EnvelopeScene progress={progress} look={look} className="!absolute inset-0" label="Phong bì thiệp mời — chạm để mở" />
        ) : supported === false ? (
          <div className="grid h-full place-items-center p-10">
            <div className="w-[min(70vw,360px)] [perspective:1200px]">
              <div className="shadow-2xl [transform:rotateX(10deg)_rotateY(-12deg)]">
                <DesignCanvas doc={doc} assets={assets} vars={vars} showPlaceholders={false} />
              </div>
            </div>
          </div>
        ) : (
          <div className="grid h-full place-items-center">
            <span className="size-10 animate-spin rounded-full border-2 border-current border-t-transparent opacity-40" />
          </div>
        )}
      </div>

      <div className="relative z-10 flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={open}
          disabled={opening}
          className="group relative overflow-hidden rounded-full px-9 py-3.5 text-sm font-medium uppercase tracking-[0.2em] shadow-xl transition disabled:opacity-0"
          style={{ background: accent, color: readableOn(accent) }}
        >
          <span className="relative z-10">Mở thiệp</span>
          <span aria-hidden className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent transition duration-700 group-hover:translate-x-full" />
        </button>
        <p className="text-xs opacity-60">{opening ? "" : "Chạm để mở phong bì"}</p>
      </div>
    </div>
  );
}

export function isDark(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (r * 299 + g * 587 + b * 114) / 1000 < 128;
}

function lum(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** WCAG contrast ratio of two #rrggbb colours. */
export function contrast(a: string, b: string) {
  if (!/^#[0-9a-f]{6}/i.test(a) || !/^#[0-9a-f]{6}/i.test(b)) return 21;
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** The colour itself if it reads on the background, otherwise plain ink/paper. */
export function legibleOn(color: string, bg: string, min = 3) {
  return contrast(color, bg) >= min ? color : readableOn(bg);
}

export function readableOn(hex: string) {
  return isDark(hex) ? "#fffdf8" : "#1d1a16";
}
