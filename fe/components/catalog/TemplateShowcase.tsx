"use client";

import { useMemo, useState } from "react";
import type { DesignDocument } from "@/lib/domain/design-document.schema";
import type { Experience3D } from "@/lib/domain/experience.schema";
import { DesignCanvas } from "@/components/design/DesignCanvas";
import { DesignEnvelope } from "@/components/three/DesignEnvelope";

const ROLE_LABEL: Record<string, string> = { front: "Mặt trước", back: "Mặt sau", "inside-left": "Trang trong trái", "inside-right": "Trang trong phải", insert: "Thiệp phụ", "envelope-liner": "Lót phong bì", custom: "Trang" };

/** Product stage: every page of the real design, its curated palettes, and the 3D envelope. */
export function TemplateShowcase({ design, experience, name }: { design: DesignDocument; experience: Experience3D | null; name: string }) {
  const [view, setView] = useState<number | "3d">(0);
  const [paletteId, setPaletteId] = useState<string | null>(null);

  const doc = useMemo<DesignDocument>(() => {
    const p = design.tokens.palettes.find((x) => x.id === paletteId);
    return p ? { ...design, tokens: { ...design.tokens, colors: { ...design.tokens.colors, ...p.colors } } } : design;
  }, [design, paletteId]);

  const backdrop = doc.tokens.colors.paper ?? "#ede5d6";
  const palettes = [{ id: null as string | null, name: "Bản gốc", colors: design.tokens.colors }, ...design.tokens.palettes];

  return (
    <div>
      <div className="relative grid aspect-[4/5] place-items-center overflow-hidden rounded-[2px] md:aspect-[5/5]" style={{ background: `color-mix(in oklab, ${backdrop} 45%, #e8dfcf)` }}>
        {view === "3d" ? (
          <DesignEnvelope doc={doc} experience={experience} className="absolute inset-0" autoOpen />
        ) : (
          <div className={`${doc.canvas.width > doc.canvas.height ? "w-[78%]" : "w-[58%]"} transition-transform duration-700`}>
            <DesignCanvas doc={doc} pageIndex={view} className="shadow-[var(--shadow-lift)]" />
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2" role="tablist" aria-label={`Các mặt của ${name}`}>
          {doc.pages.map((p, i) => (
            <button key={p.id} type="button" role="tab" aria-selected={view === i} onClick={() => setView(i)} className={`w-16 rounded-[2px] p-1 transition ${view === i ? "ring-1 ring-ink" : "opacity-70 hover:opacity-100"}`} title={ROLE_LABEL[p.role] ?? p.name}>
              <DesignCanvas doc={doc} pageIndex={i} />
              <span className="sr-only">{ROLE_LABEL[p.role] ?? p.name}</span>
            </button>
          ))}
          {experience ? (
            <button type="button" role="tab" aria-selected={view === "3d"} onClick={() => setView("3d")} className={`grid w-16 place-items-center rounded-[2px] border text-xs transition ${view === "3d" ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`}>
              3D
            </button>
          ) : null}
        </div>
        {palettes.length > 1 ? (
          <div className="flex items-center gap-2" aria-label="Bảng màu có sẵn">
            <span className="eyebrow mr-1">Bảng màu</span>
            {palettes.map((p) => (
              <button key={p.id ?? "base"} type="button" onClick={() => setPaletteId(p.id)} aria-pressed={paletteId === p.id} title={p.name} className={`flex overflow-hidden rounded-full ring-offset-2 ring-offset-paper transition ${paletteId === p.id ? "ring-1 ring-ink" : ""}`}>
                {Object.values(p.colors).slice(0, 3).map((c, i) => <span key={i} className="block size-5" style={{ background: c }} />)}
                <span className="sr-only">{p.name}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
