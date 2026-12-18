"use client";

import { useRef, type PointerEvent as ReactPointerEvent } from "react";
import type { DesignDocument, Layer } from "@/lib/domain/design-document.schema";
import { DesignCanvas } from "@/components/design/DesignCanvas";
import { can, isSelectable } from "@/lib/editor/model";

type DragMode = "move" | "resize";

/**
 * The page being edited plus an interaction layer drawn in the same
 * coordinate space. Only layers the template lets the customer touch get a hit
 * area; locked art simply cannot be grabbed.
 */
export function Stage({
  doc,
  pageIndex,
  assets,
  selectedId,
  onSelect,
  onMove,
  onCommitMove,
  showGuides,
}: {
  doc: DesignDocument;
  pageIndex: number;
  assets: Record<string, string>;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** Live geometry while dragging (no history entry). */
  onMove: (id: string, geo: { x: number; y: number; width: number; height: number }) => void;
  /** Drag ended: record one undo step. */
  onCommitMove: () => void;
  showGuides: boolean;
}) {
  const trim = useRef<HTMLDivElement>(null);
  const page = doc.pages[pageIndex];
  const drag = useRef<{ id: string; mode: DragMode; startX: number; startY: number; geo: { x: number; y: number; width: number; height: number }; aspect: number } | null>(null);

  const mmPerPx = () => doc.canvas.width / (trim.current?.getBoundingClientRect().width || 1);

  const start = (e: ReactPointerEvent, layer: Layer, mode: DragMode) => {
    e.stopPropagation();
    onSelect(layer.id);
    if (mode === "move" && !can(layer, "position")) return;
    if (mode === "resize" && !can(layer, "size")) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { id: layer.id, mode, startX: e.clientX, startY: e.clientY, geo: { x: layer.x, y: layer.y, width: layer.width, height: layer.height }, aspect: layer.width / layer.height };
  };

  const move = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const k = mmPerPx();
    const dx = (e.clientX - d.startX) * k, dy = (e.clientY - d.startY) * k;
    const snap = (v: number) => (e.shiftKey ? v : Math.round(v * 2) / 2); // 0.5 mm grid unless Shift
    if (d.mode === "move") {
      onMove(d.id, { ...d.geo, x: snap(d.geo.x + dx), y: snap(d.geo.y + dy) });
    } else {
      const w = Math.max(4, snap(d.geo.width + dx));
      onMove(d.id, { ...d.geo, width: w, height: Math.max(3, w / d.aspect) });
    }
  };

  const end = () => {
    if (drag.current) onCommitMove();
    drag.current = null;
  };

  const { width, height, safeMargin } = doc.canvas;
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;

  const overlay = (
    <div ref={trim} className="absolute inset-0" onPointerDown={() => onSelect(null)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      {showGuides ? (
        <div aria-hidden className="pointer-events-none absolute border border-dashed border-sky-500/50" style={{ left: pct(safeMargin, width), top: pct(safeMargin, height), right: pct(safeMargin, width), bottom: pct(safeMargin, height) }} />
      ) : null}
      {page.layers.map((l) => {
        if (!l.visible || l.type === "group" || !isSelectable(l)) return null;
        const selected = l.id === selectedId;
        return (
          <div
            key={l.id}
            role="button"
            tabIndex={-1}
            aria-label={l.name ?? l.id}
            onPointerDown={(e) => start(e, l, "move")}
            className={`absolute ${selected ? "outline outline-[1.5px] outline-sky-600" : "hover:outline hover:outline-1 hover:outline-sky-500/60"} ${can(l, "position") ? "cursor-move" : "cursor-pointer"}`}
            style={{ left: pct(l.x, width), top: pct(l.y, height), width: pct(l.width, width), height: pct(l.height, height), transform: l.rotation ? `rotate(${l.rotation}deg)` : undefined, touchAction: "none" }}
          >
            {selected && can(l, "size") ? (
              <span onPointerDown={(e) => start(e, l, "resize")} className="absolute -bottom-1.5 -right-1.5 size-3 cursor-nwse-resize rounded-full border-2 border-sky-600 bg-white" />
            ) : null}
          </div>
        );
      })}
    </div>
  );

  return <DesignCanvas doc={doc} pageIndex={pageIndex} assets={assets} overlay={overlay} className="select-none shadow-[var(--shadow-lift)]" />;
}
