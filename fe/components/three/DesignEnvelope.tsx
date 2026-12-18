"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { toPng } from "html-to-image";
import type { DesignDocument } from "@/lib/domain/design-document.schema";
import type { Experience3D } from "@/lib/domain/experience.schema";
import { DesignCanvas } from "@/components/design/DesignCanvas";
import { fontsReady } from "@/components/design/FontLoader";
import type { AssetMap } from "@/lib/design/resolve";
import { canRender3D } from "./paper";

const EnvelopeScene = dynamic(() => import("./EnvelopeScene").then((m) => m.EnvelopeScene), { ssr: false });

/**
 * The real design, slipped into a 3D envelope configured by the template's
 * Experience3D. The artwork is rendered by the same DesignCanvas used
 * everywhere, rasterised once, and mapped onto the card.
 */
export function DesignEnvelope({ doc, experience, assets, vars, className = "", autoOpen = false }: { doc: DesignDocument; experience: Experience3D | null; assets?: AssetMap; vars?: Record<string, string>; className?: string; autoOpen?: boolean }) {
  const source = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [image, setImage] = useState<string | null>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => setSupported(canRender3D()), []);

  useEffect(() => {
    let alive = true;
    const el = source.current;
    if (!el || supported === false) return;
    (async () => {
      await fontsReady();
      await new Promise((r) => setTimeout(r, 150));
      const png = await toPng(el, { pixelRatio: 2, cacheBust: true, skipFonts: false }).catch(() => null);
      if (alive) setImage(png);
    })();
    return () => {
      alive = false;
    };
  }, [doc, supported]);

  const toggle = (next = !open) => {
    setOpen(next);
    gsap.to(progress, { current: next ? 1 : 0, duration: next ? 2.4 : 1.4, ease: "power2.inOut" });
  };

  useEffect(() => {
    if (autoOpen && image) {
      const t = setTimeout(() => toggle(true), 700);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpen, image]);

  const env = experience?.envelope;
  const colors = doc.tokens.colors;
  const accent = colors.accent ?? "#b08d57";
  const look = {
    envelope: env?.color ?? "#e9dfcf",
    liner: { base: colors.ink ?? "#2e3a2f", line: accent, accent: colors.paper ?? "#f6f1e7" },
    seal: env?.seal.type === "none" ? env.color : (env?.seal.color ?? "#7a1f2b"),
    cardPaper: experience?.paper.color ?? colors.paper ?? "#fbf7ef",
    cardImage: image ?? undefined,
    cardAspect: doc.canvas.width / doc.canvas.height,
  };

  return (
    <div className={`relative ${className}`}>
      {/* Off-screen source for the rasterised card face. */}
      <div aria-hidden className="pointer-events-none fixed -left-[10000px] top-0 w-[900px]">
        <DesignCanvas ref={source} doc={doc} assets={assets} vars={vars} showPlaceholders />
      </div>
      {supported && image ? (
        <>
          <EnvelopeScene progress={progress} look={look} className="!absolute inset-0" label="Phong bì 3D của mẫu thiệp" />
          <button type="button" onClick={() => toggle()} className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 text-sm text-paper shadow-lg transition hover:bg-oxblood">
            {open ? "Cất thiệp vào phong bì" : "Mở phong bì"}
          </button>
        </>
      ) : supported === false ? (
        <div className="grid h-full place-items-center p-8">
          <div className="w-[58%] [perspective:1200px]">
            <div className="shadow-[var(--shadow-lift)] [transform:rotateX(8deg)_rotateY(-14deg)]">
              <DesignCanvas doc={doc} assets={assets} vars={vars} />
            </div>
          </div>
        </div>
      ) : (
        <div className="grid h-full place-items-center text-sm text-muted">Đang dựng phong bì…</div>
      )}
    </div>
  );
}
