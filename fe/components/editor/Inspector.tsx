"use client";

import type { DesignDocument, Layer } from "@/lib/domain/design-document.schema";
import { can } from "@/lib/editor/model";
import { resolveColor } from "@/lib/design/resolve";

const label = "mb-1.5 block text-[0.75rem] text-ink-soft";
const input = "w-full rounded-[2px] border border-line bg-card px-3 py-2 text-sm outline-none focus-visible:border-ink";

/**
 * Properties of the selected layer: exactly the controls its edit policy
 * allows, nothing else. The server re-checks every change on save.
 */
export function Inspector({
  layer,
  doc,
  fieldLabel,
  onText,
  onPatch,
  onRemove,
  onChoosePhoto,
}: {
  layer: Layer;
  doc: DesignDocument;
  fieldLabel: string | null;
  onText: (value: string) => void;
  onPatch: (patch: (l: Layer) => Layer, coalesce?: boolean) => void;
  onRemove: () => void;
  onChoosePhoto: () => void;
}) {
  const user = layer.origin === "user";
  const style = layer.type === "text" ? (user ? { fonts: "any" as const, colors: "palette" as const, fontSize: { min: 5, max: 120 }, spacing: true, alignment: true } : layer.editable.style) : undefined;
  const tokens = Object.keys(doc.tokens.colors);

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">{TYPE_LABEL[layer.type]}</p>
        <p className="mt-1 font-display text-xl">{layer.name ?? fieldLabel ?? (layer.type === "text" ? "Dòng chữ" : layer.type === "image" ? "Khung ảnh" : "Phần tử")}</p>
      </div>

      {layer.type === "text" && can(layer, "content") ? (
        <div>
          <label className={label} htmlFor="ins-text">Nội dung{fieldLabel ? <span className="text-muted"> · cập nhật “{fieldLabel}” ở mọi nơi</span> : null}</label>
          <textarea id="ins-text" className={`${input} min-h-20 resize-y`} value={layer.text} onChange={(e) => onText(e.target.value)} maxLength={4000} />
          {layer.text.includes("{{guest}}") ? <p className="mt-1.5 text-[0.6875rem] text-muted">Giữ nguyên “{"{{guest}}"}”: đó là chỗ tên khách được điền tự động.</p> : null}
        </div>
      ) : null}

      {layer.type === "text" && style?.fontSize ? (
        <div>
          <label className={label} htmlFor="ins-size">Cỡ chữ · {layer.style.fontSize.toFixed(1)} pt</label>
          <input id="ins-size" type="range" className="w-full accent-[var(--color-ink)]" min={style.fontSize.min} max={style.fontSize.max} step={0.5} value={layer.style.fontSize} onChange={(e) => onPatch((l) => (l.type === "text" ? { ...l, style: { ...l.style, fontSize: Number(e.target.value) } } : l), true)} />
        </div>
      ) : null}

      {layer.type === "text" && style && style.colors !== "none" ? (
        <div>
          <span className={label}>Màu chữ</span>
          <div className="flex flex-wrap gap-2">
            {tokens.map((t) => (
              <button key={t} type="button" title={t} onClick={() => onPatch((l) => (l.type === "text" ? { ...l, style: { ...l.style, color: `token:${t}` } } : l))} aria-pressed={layer.style.color === `token:${t}`} className={`size-7 rounded-full border border-ink/15 ring-offset-2 ${layer.style.color === `token:${t}` ? "ring-2 ring-ink" : ""}`} style={{ background: resolveColor(`token:${t}`, doc.tokens) }} />
            ))}
          </div>
        </div>
      ) : null}

      {layer.type === "text" && style?.alignment ? (
        <div>
          <span className={label}>Căn lề</span>
          <div className="flex gap-1">
            {(["left", "center", "right"] as const).map((a) => (
              <button key={a} type="button" onClick={() => onPatch((l) => (l.type === "text" ? { ...l, style: { ...l.style, textAlign: a } } : l))} aria-pressed={layer.style.textAlign === a} className={`flex-1 rounded-[2px] border py-1.5 text-xs ${layer.style.textAlign === a ? "border-ink bg-ink text-paper" : "border-line"}`}>
                {{ left: "Trái", center: "Giữa", right: "Phải" }[a]}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {layer.type === "text" && user ? (
        <div>
          <label className={label} htmlFor="ins-font">Kiểu chữ</label>
          <select id="ins-font" className={input} value={layer.style.fontToken ?? ""} onChange={(e) => onPatch((l) => (l.type === "text" ? { ...l, style: { ...l.style, fontToken: e.target.value, fontFamily: undefined } } : l))}>
            {Object.entries(doc.tokens.fonts).map(([k, f]) => <option key={k} value={k}>{f.family}</option>)}
          </select>
        </div>
      ) : null}

      {layer.type === "image" && can(layer, "content") ? (
        <div className="space-y-4">
          <button type="button" onClick={onChoosePhoto} className="w-full rounded-full border border-ink px-4 py-2 text-sm hover:bg-ink hover:text-paper">{layer.assetId ? "Đổi ảnh" : "Chọn ảnh"}</button>
          {layer.assetId ? (
            <>
              <div>
                <label className={label} htmlFor="ins-zoom">Phóng to · {layer.crop.scale.toFixed(2)}×</label>
                <input id="ins-zoom" type="range" className="w-full accent-[var(--color-ink)]" min={1} max={3} step={0.01} value={layer.crop.scale} onChange={(e) => onPatch((l) => (l.type === "image" ? { ...l, crop: { ...l.crop, scale: Number(e.target.value) } } : l), true)} />
              </div>
              <div>
                <label className={label} htmlFor="ins-ox">Vị trí ngang</label>
                <input id="ins-ox" type="range" className="w-full accent-[var(--color-ink)]" min={0} max={1} step={0.01} value={layer.crop.offsetX} onChange={(e) => onPatch((l) => (l.type === "image" ? { ...l, crop: { ...l.crop, offsetX: Number(e.target.value) } } : l), true)} />
              </div>
              <div>
                <label className={label} htmlFor="ins-oy">Vị trí dọc</label>
                <input id="ins-oy" type="range" className="w-full accent-[var(--color-ink)]" min={0} max={1} step={0.01} value={layer.crop.offsetY} onChange={(e) => onPatch((l) => (l.type === "image" ? { ...l, crop: { ...l.crop, offsetY: Number(e.target.value) } } : l), true)} />
              </div>
              <button type="button" onClick={() => onPatch((l) => (l.type === "image" ? { ...l, assetId: null, crop: { offsetX: 0.5, offsetY: 0.5, scale: 1, rotation: 0, flipX: false } } : l))} className="text-sm text-muted link-underline">Bỏ ảnh</button>
            </>
          ) : null}
        </div>
      ) : null}

      {can(layer, "opacity") ? (
        <div>
          <label className={label} htmlFor="ins-op">Độ đậm · {Math.round(layer.opacity * 100)}%</label>
          <input id="ins-op" type="range" className="w-full accent-[var(--color-ink)]" min={0.1} max={1} step={0.01} value={layer.opacity} onChange={(e) => onPatch((l) => ({ ...l, opacity: Number(e.target.value) }), true)} />
        </div>
      ) : null}

      {can(layer, "rotation") ? (
        <div>
          <label className={label} htmlFor="ins-rot">Xoay · {Math.round(layer.rotation)}°</label>
          <input id="ins-rot" type="range" className="w-full accent-[var(--color-ink)]" min={-180} max={180} step={1} value={layer.rotation} onChange={(e) => onPatch((l) => ({ ...l, rotation: Number(e.target.value) }), true)} />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2 border-t border-line pt-5">
        {can(layer, "visibility") ? (
          <button type="button" onClick={() => onPatch((l) => ({ ...l, visible: !l.visible }))} className="rounded-full border border-line px-4 py-1.5 text-sm hover:border-ink">{layer.visible ? "Ẩn" : "Hiện lại"}</button>
        ) : null}
        {can(layer, "remove") ? (
          <button type="button" onClick={onRemove} className="rounded-full border border-oxblood/40 px-4 py-1.5 text-sm text-oxblood hover:bg-oxblood hover:text-paper">Xoá</button>
        ) : null}
      </div>
      {!user ? <p className="text-[0.6875rem] text-muted">Những thuộc tính khác của phần tử này được nhà thiết kế khoá để giữ bố cục.</p> : <p className="text-[0.6875rem] text-muted">Kéo để di chuyển · kéo chấm góc để đổi cỡ · phím mũi tên để dịch từng chút.</p>}
    </div>
  );
}

const TYPE_LABEL: Record<Layer["type"], string> = { text: "Chữ", image: "Ảnh", shape: "Hình", decor: "Hoạ tiết", group: "Nhóm" };
