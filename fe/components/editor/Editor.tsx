"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Layer } from "@/lib/domain/design-document.schema";
import { DesignCanvas } from "@/components/design/DesignCanvas";
import { DesignEnvelope } from "@/components/three/DesignEnvelope";
import { addLayer, applyColors, applyField, applyFont, can, commit, newId, redo, removeLayer, undo, updateLayer, userLayerCount, type EditorDesign, type History, type Work } from "@/lib/editor/model";
import { useAutosave } from "@/lib/editor/useAutosave";
import { buildPrintPdf, download, renderPagePng } from "@/lib/editor/export";
import { getOrnament } from "@/components/design/ornaments";
import { Stage } from "./Stage";
import { Inspector } from "./Inspector";
import { AddPanel, ContentPanel, EnvelopePanel, PhotosPanel, StylePanel, type Photo } from "./panels";

type Tab = "content" | "photos" | "style" | "add" | "envelope";

export function Editor({ design }: { design: EditorDesign }) {
  const router = useRouter();
  const template = design.template;
  const [history, setHistory] = useState<History>(() => ({ past: [], present: { card: design.document, story: design.story, experience: design.experience }, future: [] }));
  const work = history.present;
  const [title, setTitle] = useState(design.title);
  const [assets, setAssets] = useState<Record<string, string>>(design.assets);
  const [pageIndex, setPageIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("content");
  const [preview, setPreview] = useState<"none" | "card" | "3d">("none");
  const [guides, setGuides] = useState(true);
  const [exporting, setExporting] = useState<string | null>(null);
  const { state: save, flush } = useAutosave(design.id, design.revision, work, title);
  const dragBase = useRef<Work | null>(null);

  const doc = work.card;
  const page = doc.pages[pageIndex];
  const selected = page.layers.find((l) => l.id === selectedId) ?? null;

  const change = useCallback((fn: (w: Work) => Work, coalesce = false) => setHistory((h) => commit(h, fn(h.present), coalesce)), []);

  const onField = (key: string, value: string) => change((w) => applyField(w, key, value), true);

  const onText = (value: string) => {
    if (!selected || selected.type !== "text") return;
    if (selected.fieldKey) onField(selected.fieldKey, value);
    else change((w) => updateLayer(w, pageIndex, selected.id, (l) => (l.type === "text" ? { ...l, text: value } : l)), true);
  };

  const placePhoto = (p: Photo) => {
    setAssets((a) => ({ ...a, [p.id]: p.url }));
    // Selected frame first, else the first empty frame on this page, else on any page.
    let target: { pi: number; id: string } | null = selected?.type === "image" && can(selected, "content") ? { pi: pageIndex, id: selected.id } : null;
    if (!target) {
      for (const [pi, pg] of doc.pages.entries()) {
        const l = pg.layers.find((x) => x.type === "image" && !x.assetId && can(x, "content"));
        if (l && (pi === pageIndex || !target)) target = { pi, id: l.id };
        if (target?.pi === pageIndex) break;
      }
    }
    if (!target) return;
    const t = target;
    change((w) => updateLayer(w, t.pi, t.id, (l) => (l.type === "image" ? { ...l, assetId: p.id, crop: { offsetX: 0.5, offsetY: 0.5, scale: 1, rotation: 0, flipX: false }, visible: true } : l)));
    setPageIndex(t.pi);
    setSelectedId(t.id);
  };

  const used = userLayerCount(doc, template.design);
  const policy = template.design.editable;

  const addText = () => {
    const id = newId("text");
    const fontToken = Object.keys(doc.tokens.fonts)[0];
    const w = doc.canvas.width * 0.7;
    const layer: Layer = {
      id, type: "text", origin: "user", text: "Dòng chữ mới", x: (doc.canvas.width - w) / 2, y: doc.canvas.height * 0.45, width: w, height: 10, rotation: 0, opacity: 1, visible: true, blendMode: "normal", autoFit: "shrink",
      style: { fontToken, fontSize: 12, lineHeight: 1.2, letterSpacing: 0, color: "token:ink", textAlign: "center", textTransform: "none", fontFeatures: [] },
      editable: { content: true, position: true, size: true, rotation: true, opacity: true, visibility: true, remove: true },
    };
    change((w2) => addLayer(w2, pageIndex, layer));
    setSelectedId(id);
  };

  const addDecor = (orn: string) => {
    const o = getOrnament(`orn:${orn}`);
    const id = newId("decor");
    const w = doc.canvas.width * 0.3;
    const h = w / (o?.aspect && o.aspect > 0.2 && o.aspect < 12 ? o.aspect : 1);
    const layer: Layer = {
      id, type: "decor", origin: "user", assetId: `orn:${orn}`, x: (doc.canvas.width - w) / 2, y: (doc.canvas.height - h) / 2, width: w, height: h, rotation: 0, opacity: 1, visible: true, blendMode: "normal", finish: "none",
      recolor: { ink: "token:ink", accent: "token:accent", fill: "token:paper" },
      editable: { content: true, position: true, size: true, rotation: true, opacity: true, visibility: true, remove: true },
    };
    change((w2) => addLayer(w2, pageIndex, layer));
    setSelectedId(id);
  };

  const addPhotoFrame = () => {
    const id = newId("photo");
    const w = doc.canvas.width * 0.5;
    const layer: Layer = {
      id, type: "image", origin: "user", assetId: null, placeholder: "Ảnh", x: (doc.canvas.width - w) / 2, y: doc.canvas.height * 0.3, width: w, height: w, rotation: 0, opacity: 1, visible: true, blendMode: "normal", filter: "none",
      crop: { offsetX: 0.5, offsetY: 0.5, scale: 1, rotation: 0, flipX: false }, mask: { shape: "rect", radius: 0 },
      editable: { content: true, position: true, size: true, rotation: true, opacity: true, visibility: true, remove: true },
    };
    change((w2) => addLayer(w2, pageIndex, layer));
    setSelectedId(id);
    setTab("photos");
  };

  // Keyboard: undo/redo, delete, nudge.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        setHistory((h) => (e.shiftKey ? redo(h) : undo(h)));
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        setHistory(redo);
      } else if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void flush();
      } else if (selected && (e.key === "Delete" || e.key === "Backspace") && can(selected, "remove")) {
        e.preventDefault();
        change((w) => removeLayer(w, pageIndex, selected.id));
        setSelectedId(null);
      } else if (selected && can(selected, "position") && e.key.startsWith("Arrow")) {
        e.preventDefault();
        const step = e.shiftKey ? 2 : 0.5;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        change((w) => updateLayer(w, pageIndex, selected.id, (l) => ({ ...l, x: l.x + dx, y: l.y + dy })), true);
      } else if (e.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, pageIndex, change, flush]);

  const hiddenLayers = page.layers.filter((l) => !l.visible && can(l, "visibility"));
  const fieldLabel = selected?.type === "text" && selected.fieldKey ? (doc.fields.find((f) => f.key === selected.fieldKey)?.label ?? null) : null;

  /* ───────── export ───────── */
  const exportRoot = useRef<HTMLDivElement>(null);
  const [exportPages, setExportPages] = useState(false);

  const runExport = async (kind: "png" | "pdf") => {
    setExporting(kind === "png" ? "Đang xuất ảnh…" : "Đang dựng file in 300 DPI…");
    setExportPages(true);
    try {
      await new Promise((r) => setTimeout(r, 400));
      const nodes = [...(exportRoot.current?.querySelectorAll<HTMLElement>("[data-design-page]") ?? [])];
      // Unpaid designs export a proof with a watermark; buying either product unlocks clean files.
      const mark = design.license || design.hasPrintOrder ? undefined : "BẢN XEM TRƯỚC · THIỆP MỜI";
      const safe = title.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 60) || "thiep";
      if (kind === "png") {
        const el = nodes[pageIndex];
        const png = await renderPagePng(el, doc.canvas.width + doc.canvas.bleed * 2, 200, mark);
        download(png, `${safe}-${page.id}.png`);
      } else {
        const bleedW = doc.canvas.width + doc.canvas.bleed * 2;
        const pages = [];
        for (const el of nodes) pages.push({ png: await renderPagePng(el, bleedW, 300, mark) });
        download(await buildPrintPdf(pages, doc.canvas, { title }), `${safe}-ban-in.pdf`);
      }
    } catch (e) {
      alert(`Không xuất được file: ${(e as Error).message}`);
    } finally {
      setExportPages(false);
      setExporting(null);
    }
  };

  const tabs = useMemo(() => {
    const list: { id: Tab; label: string; icon: string }[] = [
      { id: "content", label: "Thông tin", icon: "Aa" },
      { id: "photos", label: "Ảnh", icon: "▣" },
      { id: "style", label: "Màu & chữ", icon: "◐" },
    ];
    if (policy.addLayers.length && policy.maxUserLayers) list.push({ id: "add", label: "Thêm", icon: "+" });
    if (work.experience?.envelope) list.push({ id: "envelope", label: "Phong bì", icon: "✉" });
    return list;
  }, [policy.addLayers.length, policy.maxUserLayers, work.experience]);

  const saveLabel = { saved: save.savedAt ? "Đã lưu" : "Đã lưu", dirty: "Chưa lưu", saving: "Đang lưu…", error: "Lỗi khi lưu", conflict: "Có phiên bản mới hơn" }[save.status];

  return (
    <div className="grid h-dvh grid-rows-[auto_1fr] bg-paper-deep">
      {/* top bar */}
      <header className="flex items-center gap-3 border-b border-line bg-paper px-4 py-2.5">
        <Link href="/tai-khoan/thiet-ke" className="grid size-9 place-items-center rounded-full hover:bg-ink/5" aria-label="Về Thiết kế của tôi">←</Link>
        <input value={title} onChange={(e) => setTitle(e.target.value.slice(0, 120))} aria-label="Tên thiết kế" className="min-w-0 max-w-xs flex-1 truncate rounded-[2px] bg-transparent px-2 py-1 font-display text-lg outline-none hover:bg-ink/5 focus:bg-card" />
        <span role="status" className={`hidden text-xs sm:inline ${save.status === "error" || save.status === "conflict" ? "text-oxblood" : "text-muted"}`}>{saveLabel}</span>
        <div className="ml-auto flex items-center gap-1">
          <button type="button" onClick={() => setHistory(undo)} disabled={!history.past.length} className="grid size-9 place-items-center rounded-full hover:bg-ink/5 disabled:opacity-30" aria-label="Hoàn tác (Ctrl+Z)" title="Hoàn tác (Ctrl+Z)">↶</button>
          <button type="button" onClick={() => setHistory(redo)} disabled={!history.future.length} className="grid size-9 place-items-center rounded-full hover:bg-ink/5 disabled:opacity-30" aria-label="Làm lại (Ctrl+Shift+Z)" title="Làm lại">↷</button>
          <span className="mx-2 hidden h-5 w-px bg-line md:block" />
          <button type="button" onClick={() => setPreview("card")} className="hidden rounded-full px-3 py-1.5 text-sm hover:bg-ink/5 md:block">Xem trước</button>
          {work.experience ? <button type="button" onClick={() => setPreview("3d")} className="hidden rounded-full px-3 py-1.5 text-sm hover:bg-ink/5 md:block">3D</button> : null}
          {work.story ? <Link href={`/thiet-ke/${design.id}/ke-chuyen`} onClick={() => void flush()} className="hidden rounded-full px-3 py-1.5 text-sm hover:bg-ink/5 md:block">Trang kể chuyện</Link> : null}
          <details className="relative">
            <summary className="cursor-pointer list-none rounded-full px-3 py-1.5 text-sm hover:bg-ink/5">Tải về</summary>
            <div className="absolute right-0 z-20 mt-2 w-60 rounded-[2px] border border-line bg-card p-1 shadow-xl">
              <button type="button" onClick={() => runExport("png")} className="block w-full rounded-[2px] px-3 py-2 text-left text-sm hover:bg-ink/5">Ảnh PNG (trang đang xem)</button>
              <button type="button" onClick={() => runExport("pdf")} className="block w-full rounded-[2px] px-3 py-2 text-left text-sm hover:bg-ink/5">PDF in ấn · 300 DPI, tràn lề {doc.canvas.bleed} mm, dấu cắt</button>
              {!design.license && !design.hasPrintOrder ? <p className="border-t border-line px-3 py-2 text-[0.6875rem] text-muted">Bản tải về có dấu “Bản xem trước”. Sau khi mua thiệp online hoặc đặt in, file sẽ không còn dấu.</p> : null}
            </div>
          </details>
          <button
            type="button"
            onClick={async () => {
              if (await flush()) router.push(`/thiet-ke/${design.id}/hoan-tat`);
            }}
            className="ml-1 rounded-full bg-ink px-5 py-2 text-sm text-paper hover:bg-oxblood"
          >
            Tiếp tục →
          </button>
        </div>
      </header>

      {save.status === "conflict" ? (
        <div role="alert" className="absolute inset-x-0 top-14 z-30 mx-auto w-fit rounded-full bg-oxblood px-5 py-2 text-sm text-paper shadow-lg">
          {save.message} <button type="button" className="ml-2 underline" onClick={() => location.reload()}>Tải lại</button>
        </div>
      ) : null}

      <div className="grid min-h-0 grid-cols-1 md:grid-cols-[76px_320px_1fr] xl:grid-cols-[76px_320px_1fr_300px]">
        {/* rail */}
        <nav aria-label="Công cụ" className="flex gap-1 overflow-x-auto border-b border-line bg-paper p-2 md:flex-col md:border-b-0 md:border-r">
          {tabs.map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-pressed={tab === t.id} className={`flex min-w-16 flex-col items-center gap-1 rounded-[2px] px-1 py-2.5 text-[0.6875rem] transition ${tab === t.id ? "bg-ink text-paper" : "text-ink-soft hover:bg-ink/5"}`}>
              <span className="text-base leading-none" aria-hidden>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </nav>

        {/* panel */}
        <aside className="min-h-0 overflow-y-auto border-r border-line bg-paper p-6 max-md:max-h-[40vh]" data-lenis-prevent>
          {tab === "content" ? <ContentPanel fields={doc.fields} onChange={onField} /> : null}
          {tab === "photos" ? <PhotosPanel onPick={placePhoto} onUploaded={(p) => setAssets((a) => ({ ...a, [p.id]: p.url }))} pickLabel={selected?.type === "image" ? (selected.placeholder ?? "khung ảnh đang chọn") : null} /> : null}
          {tab === "style" ? <StylePanel doc={doc} template={template.design} onColors={(c) => change((w) => applyColors(w, c))} onFont={(t, f) => change((w) => applyFont(w, t, f))} /> : null}
          {tab === "add" ? <AddPanel allowed={policy.addLayers} used={used} max={policy.maxUserLayers} onAddText={addText} onAddDecor={addDecor} onAddPhoto={addPhotoFrame} /> : null}
          {tab === "envelope" && work.experience ? <EnvelopePanel experience={work.experience} onChange={(e) => change((w) => ({ ...w, experience: e }))} /> : null}
        </aside>

        {/* stage */}
        <main className="relative flex min-h-0 flex-col overflow-hidden">
          <div className="grid flex-1 place-items-center overflow-auto p-6 md:p-10">
            <div style={{ width: `min(100%, calc((100dvh - 15rem) * ${doc.canvas.width / doc.canvas.height}))`, maxWidth: doc.canvas.width > doc.canvas.height ? 760 : 520 }}>
              <Stage
                doc={doc}
                pageIndex={pageIndex}
                assets={assets}
                selectedId={selectedId}
                onSelect={setSelectedId}
                showGuides={guides}
                onMove={(id, geo) => {
                  setHistory((h) => {
                    dragBase.current ??= h.present;
                    return { ...h, present: updateLayer(h.present, pageIndex, id, (l) => ({ ...l, ...geo })) };
                  });
                }}
                onCommitMove={() => {
                  const base = dragBase.current;
                  dragBase.current = null;
                  if (base) setHistory((h) => ({ past: [...h.past, base].slice(-80), present: h.present, future: [] }));
                }}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 border-t border-line bg-paper/80 px-4 py-2.5 text-sm backdrop-blur">
            {doc.pages.map((p, i) => (
              <button key={p.id} type="button" onClick={() => { setPageIndex(i); setSelectedId(null); }} aria-pressed={pageIndex === i} className={`rounded-full px-3 py-1 ${pageIndex === i ? "bg-ink text-paper" : "hover:bg-ink/5"}`}>{p.name}</button>
            ))}
            <span className="mx-2 h-4 w-px bg-line" />
            <label className="flex items-center gap-1.5 text-xs text-muted"><input type="checkbox" checked={guides} onChange={(e) => setGuides(e.target.checked)} /> Lề an toàn</label>
            {hiddenLayers.length ? (
              <span className="text-xs text-muted">
                Đã ẩn: {hiddenLayers.map((l) => (
                  <button key={l.id} type="button" className="ml-1 underline" onClick={() => change((w) => updateLayer(w, pageIndex, l.id, (x) => ({ ...x, visible: true })))}>{l.name ?? l.id}</button>
                ))}
              </span>
            ) : null}
          </div>
        </main>

        {/* inspector */}
        <aside className="hidden min-h-0 overflow-y-auto border-l border-line bg-paper p-6 xl:block" data-lenis-prevent>
          {selected ? (
            <Inspector
              layer={selected}
              doc={doc}
              fieldLabel={fieldLabel}
              onText={onText}
              onPatch={(fn, coalesce) => change((w) => updateLayer(w, pageIndex, selected.id, fn), coalesce)}
              onRemove={() => {
                change((w) => removeLayer(w, pageIndex, selected.id));
                setSelectedId(null);
              }}
              onChoosePhoto={() => setTab("photos")}
            />
          ) : (
            <div className="text-sm text-ink-soft">
              <p className="font-display text-xl text-ink">Chọn một phần tử</p>
              <p className="mt-2">Bấm vào chữ hoặc khung ảnh có viền xanh khi rê chuột để chỉnh. Bố cục, hoạ tiết và kiểu chữ gốc được khoá để giữ trọn thiết kế.</p>
              <dl className="mt-8 space-y-2 text-xs text-muted">
                <div className="flex justify-between"><dt>Mẫu</dt><dd>{template.name} · v{template.version}</dd></div>
                <div className="flex justify-between"><dt>Khổ thiệp</dt><dd>{doc.canvas.width} × {doc.canvas.height} mm</dd></div>
                <div className="flex justify-between"><dt>Tràn lề</dt><dd>{doc.canvas.bleed} mm</dd></div>
              </dl>
            </div>
          )}
        </aside>
      </div>

      {/* mobile inspector */}
      {selected ? (
        <div className="fixed inset-x-0 bottom-0 z-30 max-h-[45vh] overflow-y-auto rounded-t-2xl border-t border-line bg-paper p-5 shadow-2xl xl:hidden" data-lenis-prevent>
          <button type="button" onClick={() => setSelectedId(null)} className="float-right text-sm text-muted">Đóng</button>
          <Inspector layer={selected} doc={doc} fieldLabel={fieldLabel} onText={onText} onPatch={(fn, coalesce) => change((w) => updateLayer(w, pageIndex, selected.id, fn), coalesce)} onRemove={() => { change((w) => removeLayer(w, pageIndex, selected.id)); setSelectedId(null); }} onChoosePhoto={() => setTab("photos")} />
        </div>
      ) : null}

      {/* preview */}
      {preview !== "none" ? (
        <div className="fixed inset-0 z-40 grid place-items-center bg-night/85 p-6 backdrop-blur" role="dialog" aria-modal="true" aria-label="Xem trước" onClick={() => setPreview("none")}>
          <div className={preview === "3d" ? "relative h-[80vh] w-full max-w-4xl" : `w-full ${doc.canvas.width > doc.canvas.height ? "max-w-3xl" : "max-w-md"}`} onClick={(e) => e.stopPropagation()}>
            {preview === "3d" ? <DesignEnvelope doc={doc} experience={work.experience} assets={assets} className="h-full" autoOpen /> : <DesignCanvas doc={doc} pageIndex={pageIndex} assets={assets} showPlaceholders={false} className="shadow-2xl" />}
          </div>
          <button type="button" className="absolute right-6 top-6 rounded-full bg-paper px-4 py-2 text-sm" onClick={() => setPreview("none")}>Đóng</button>
        </div>
      ) : null}

      {/* export renderer: full-bleed pages off-screen */}
      {exportPages ? (
        <div ref={exportRoot} aria-hidden className="pointer-events-none fixed -left-[20000px] top-0 w-[1000px]">
          {doc.pages.map((p, i) => <DesignCanvas key={p.id} doc={doc} pageIndex={i} assets={assets} withBleed showPlaceholders={false} />)}
        </div>
      ) : null}
      {exporting ? <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 text-sm text-paper shadow-xl">{exporting}</div> : null}
    </div>
  );
}
