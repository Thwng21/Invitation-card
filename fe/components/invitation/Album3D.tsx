"use client";

import { useEffect, useRef, useState } from "react";

export type AlbumItem = { src?: string; node?: React.ReactNode; alt: string; caption?: string };

/**
 * Coverflow album in CSS 3D: swipe, drag, arrow keys or tap a side photo.
 * Tapping the centre photo opens it full screen.
 */
export function Album3D({ items, accent }: { items: AlbumItem[]; accent: string }) {
  const [index, setIndex] = useState(Math.min(1, items.length - 1));
  const [drag, setDrag] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);
  const start = useRef<{ x: number; t: number } | null>(null);
  const width = 220;

  const go = (i: number) => setIndex(Math.max(0, Math.min(items.length - 1, i)));

  useEffect(() => {
    if (zoom === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(null);
      if (e.key === "ArrowRight") setZoom((z) => (z === null ? z : Math.min(items.length - 1, z + 1)));
      if (e.key === "ArrowLeft") setZoom((z) => (z === null ? z : Math.max(0, z - 1)));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom, items.length]);

  if (!items.length) return null;
  const pos = index - drag / width;

  return (
    <div className="relative select-none">
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Album ảnh"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(index + 1);
          if (e.key === "ArrowLeft") go(index - 1);
        }}
        className="relative h-[360px] touch-pan-y outline-none [perspective:1100px]"
        onPointerDown={(e) => {
          start.current = { x: e.clientX, t: Date.now() };
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => start.current && setDrag(e.clientX - start.current.x)}
        onPointerUp={(e) => {
          if (!start.current) return;
          const dx = e.clientX - start.current.x;
          const fast = Date.now() - start.current.t < 250 && Math.abs(dx) > 30;
          const steps = fast ? -Math.sign(dx) : -Math.round(dx / width);
          start.current = null;
          setDrag(0);
          if (steps) go(index + steps);
        }}
        onPointerCancel={() => {
          start.current = null;
          setDrag(0);
        }}
      >
        <div className="absolute inset-0 [transform-style:preserve-3d]">
          {items.map((it, i) => {
            const off = i - pos;
            const abs = Math.abs(off);
            if (abs > 3.5) return null;
            const x = off * width * 0.62;
            const rot = Math.max(-1, Math.min(1, off)) * -42;
            const z = -abs * 140;
            return (
              <button
                key={i}
                type="button"
                aria-label={i === index ? `Phóng to: ${it.alt}` : `Xem ảnh ${i + 1}`}
                onClick={() => (Math.abs(drag) > 5 ? undefined : i === index ? setZoom(i) : go(i))}
                className="absolute left-1/2 top-1/2 overflow-hidden rounded-xl bg-white shadow-[0_25px_50px_-20px_rgb(0_0_0/0.45)]"
                style={{
                  width,
                  height: 300,
                  marginLeft: -width / 2,
                  marginTop: -150,
                  transform: `translateX(${x}px) translateZ(${z}px) rotateY(${rot}deg)`,
                  zIndex: 100 - Math.round(abs * 10),
                  opacity: 1 - Math.max(0, abs - 2.4),
                  transition: start.current ? "none" : "transform 600ms cubic-bezier(.2,.8,.2,1), opacity 400ms",
                  filter: `brightness(${1 - Math.min(abs, 2) * 0.12})`,
                }}
              >
                {it.src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.src} alt={it.alt} draggable={false} className="size-full object-cover" loading="lazy" />
                ) : (
                  <div className="flex size-full items-center bg-[#f4f1ea] p-3"><div className="w-full shadow-md">{it.node}</div></div>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-4 flex items-center justify-center gap-4">
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Ảnh trước" className="grid size-9 place-items-center rounded-full border border-current/20 disabled:opacity-30">‹</button>
        <div className="flex gap-1.5">
          {items.map((_, i) => (
            <span key={i} className="h-1.5 rounded-full transition-all" style={{ width: i === index ? 18 : 6, background: i === index ? accent : "currentColor", opacity: i === index ? 1 : 0.25 }} />
          ))}
        </div>
        <button type="button" onClick={() => go(index + 1)} disabled={index === items.length - 1} aria-label="Ảnh sau" className="grid size-9 place-items-center rounded-full border border-current/20 disabled:opacity-30">›</button>
      </div>

      {zoom !== null ? (
        <div role="dialog" aria-modal="true" aria-label="Ảnh phóng to" className="fixed inset-0 z-50 grid place-items-center bg-black/90 p-4" onClick={() => setZoom(null)}>
          {items[zoom].src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={items[zoom].src} alt={items[zoom].alt} className="max-h-[85vh] max-w-full rounded-lg object-contain" />
          ) : (
            <div className="w-[min(90vw,520px)]">{items[zoom].node}</div>
          )}
          {items[zoom].caption ? <p className="absolute bottom-8 px-6 text-center text-sm text-white/80">{items[zoom].caption}</p> : null}
          <button type="button" className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white/10 text-white" aria-label="Đóng">✕</button>
        </div>
      ) : null}
    </div>
  );
}
