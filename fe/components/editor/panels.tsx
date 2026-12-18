"use client";

import { useEffect, useRef, useState } from "react";
import type { DesignDocument } from "@/lib/domain/design-document.schema";
import type { Field } from "@/lib/domain/common.schema";
import type { Experience3D } from "@/lib/domain/experience.schema";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import { getOrnament, OrnamentSvg } from "@/components/design/ornaments";

export function PanelTitle({ children, hint }: { children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="mb-5">
      <h2 className="font-display text-2xl">{children}</h2>
      {hint ? <p className="mt-1 text-[0.8125rem] text-muted">{hint}</p> : null}
    </div>
  );
}

const label = "mb-1.5 block text-[0.75rem] text-ink-soft";
const input = "w-full rounded-[2px] border border-line bg-card px-3 py-2 text-sm outline-none focus-visible:border-ink";

/* ───────────── content (fields) ───────────── */

export function ContentPanel({ fields, onChange }: { fields: Field[]; onChange: (key: string, value: string) => void }) {
  const visible = fields.filter((f) => !f.personalization);
  const guest = fields.find((f) => f.personalization);
  return (
    <div>
      <PanelTitle hint="Mọi chỗ dùng thông tin này trên thiệp và trang kể chuyện sẽ cập nhật cùng lúc.">Thông tin</PanelTitle>
      <div className="space-y-4">
        {visible.map((f) => (
          <FieldInput key={f.key} field={f} onChange={(v) => onChange(f.key, v)} />
        ))}
      </div>
      {guest ? (
        <div className="mt-8 rounded-[2px] bg-paper-deep p-4 text-[0.8125rem] text-ink-soft">
          <p className="font-medium text-ink">Lời mời cá nhân</p>
          <p className="mt-1">Chỗ ghi “{guest.defaultValue}” trên thiệp sẽ tự đổi thành cách xưng hô của từng khách (ví dụ “Anh Minh và gia đình”) khi bạn gửi thiệp online hoặc in theo danh sách khách.</p>
        </div>
      ) : null}
    </div>
  );
}

function FieldInput({ field, onChange }: { field: Field; onChange: (v: string) => void }) {
  const id = `f-${field.key}`;
  const value = field.defaultValue ?? "";
  const max = field.maxLength;
  if (field.type === "datetime") {
    // Stored as ISO with the Vietnam offset; edited in local wall time.
    const local = value ? value.slice(0, 16) : "";
    return (
      <div>
        <label htmlFor={id} className={label}>{field.label} <span className="text-muted">(dùng cho đếm ngược & nhắc lịch)</span></label>
        <input id={id} type="datetime-local" className={input} value={local} onChange={(e) => onChange(e.target.value ? `${e.target.value}:00+07:00` : "")} />
      </div>
    );
  }
  const multiline = field.type === "longtext" || value.includes("\n");
  return (
    <div>
      <label htmlFor={id} className={label}>
        {field.label}
        {field.required ? <span className="text-oxblood"> *</span> : null}
      </label>
      {multiline ? (
        <textarea id={id} className={`${input} min-h-24 resize-y leading-relaxed`} maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} type={field.type === "time" ? "time" : "text"} className={input} maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
      {max && value.length > max * 0.85 ? <p className="mt-1 text-right text-[0.6875rem] text-muted">{value.length}/{max}</p> : null}
    </div>
  );
}

/* ───────────── photos ───────────── */

export type Photo = { id: string; url: string; width: number | null; height: number | null; altText: string | null };

export function PhotosPanel({ onPick, pickLabel, onUploaded }: { onPick: (p: Photo) => void; pickLabel: string | null; onUploaded: (p: Photo) => void }) {
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  useEffect(() => {
    api<Photo[]>("/assets/images").then(setPhotos, (e) => setError(errorMessage(e)));
  }, []);

  const upload = async (files: FileList | File[]) => {
    setError(null);
    for (const file of Array.from(files).slice(0, 10)) {
      setBusy((b) => b + 1);
      try {
        const fd = new FormData();
        fd.append("file", file);
        const p = await api<Photo>("/assets/images", { method: "POST", body: fd });
        setPhotos((list) => [p, ...(list ?? []).filter((x) => x.id !== p.id)]);
        onUploaded(p);
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setBusy((b) => b - 1);
      }
    }
  };

  return (
    <div>
      <PanelTitle hint={pickLabel ? `Chọn một ảnh cho: ${pickLabel}` : "Chọn khung ảnh trên thiệp, rồi chọn ảnh ở đây."}>Ảnh của bạn</PanelTitle>
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void upload(e.dataTransfer.files);
        }}
        className={`grid w-full place-items-center rounded-[2px] border border-dashed px-4 py-8 text-center text-sm transition ${over ? "border-ink bg-ink/5" : "border-line hover:border-ink"}`}
      >
        <span>{busy ? `Đang tải ${busy} ảnh…` : "Kéo thả hoặc bấm để tải ảnh lên"}</span>
        <span className="mt-1 text-[0.6875rem] text-muted">JPG, PNG, HEIC · tối đa 15 MB · thông tin vị trí trong ảnh được xoá</span>
      </button>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple hidden onChange={(e) => e.target.files && upload(e.target.files)} />
      {error ? <p role="alert" className="mt-3 text-sm text-oxblood">{error}</p> : null}
      <ul className="mt-5 grid grid-cols-3 gap-2">
        {(photos ?? []).map((p) => (
          <li key={p.id} className="group relative">
            <button type="button" onClick={() => onPick(p)} className="block aspect-square w-full overflow-hidden rounded-[2px] bg-ink/5 ring-ink focus-visible:ring-2" title={p.altText ?? ""}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={p.altText ?? ""} className="size-full object-cover" loading="lazy" />
            </button>
            <button
              type="button"
              aria-label="Xoá ảnh"
              onClick={async () => {
                if (!confirm("Xoá ảnh này khỏi thư viện của bạn?")) return;
                await api(`/assets/images/${p.id}`, { method: "DELETE" }).catch((e) => setError(errorMessage(e)));
                setPhotos((l) => (l ?? []).filter((x) => x.id !== p.id));
              }}
              className="absolute right-1 top-1 hidden size-6 place-items-center rounded-full bg-paper/90 text-xs group-hover:grid"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      {photos && !photos.length && !busy ? <p className="mt-4 text-center text-[0.8125rem] text-muted">Chưa có ảnh nào.</p> : null}
    </div>
  );
}

/* ───────────── palette & typography ───────────── */

export function StylePanel({ doc, template, onColors, onFont }: { doc: DesignDocument; template: DesignDocument; onColors: (c: Record<string, string>) => void; onFont: (token: string, family: string) => void }) {
  const policy = template.editable;
  const palettes = [{ id: "base", name: "Bản gốc", colors: template.tokens.colors }, ...template.tokens.palettes];
  const active = palettes.find((p) => Object.entries(p.colors).every(([k, v]) => doc.tokens.colors[k] === v));
  return (
    <div>
      <PanelTitle hint="Bảng màu được nhà thiết kế chọn sẵn để giữ hài hoà tổng thể.">Màu sắc & kiểu chữ</PanelTitle>
      {policy.palette === "none" ? (
        <p className="text-sm text-muted">Màu sắc của mẫu này được giữ cố định.</p>
      ) : (
        <ul className="space-y-2">
          {palettes.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onColors({ ...p.colors })} aria-pressed={active?.id === p.id} className={`flex w-full items-center gap-3 rounded-[2px] border px-3 py-2.5 text-left text-sm transition ${active?.id === p.id ? "border-ink bg-card" : "border-line hover:border-ink"}`}>
                <span className="flex overflow-hidden rounded-full">
                  {Object.values(p.colors).map((c, i) => <span key={i} className="block size-5" style={{ background: c }} />)}
                </span>
                {p.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      {policy.palette === "free" ? (
        <div className="mt-6 grid grid-cols-2 gap-3">
          {Object.entries(doc.tokens.colors).map(([k, v]) => (
            <label key={k} className="flex items-center gap-2 text-sm">
              <input type="color" value={v.slice(0, 7)} onChange={(e) => onColors({ ...doc.tokens.colors, [k]: e.target.value })} className="size-8 cursor-pointer rounded border border-line" />
              {COLOR_NAME[k] ?? k}
            </label>
          ))}
        </div>
      ) : null}

      {policy.typography !== "none" ? (
        <div className="mt-10">
          <h3 className="eyebrow mb-3">Kiểu chữ</h3>
          <div className="space-y-4">
            {Object.entries(doc.tokens.fonts).map(([token, f]) => {
              const options = [...new Set([template.tokens.fonts[token]?.family, ...policy.curatedFonts].filter(Boolean) as string[])];
              return (
                <label key={token} className="block">
                  <span className={label}>{FONT_ROLE[token] ?? token}</span>
                  <select className={input} value={f.family} onChange={(e) => onFont(token, e.target.value)} style={{ fontFamily: `"${f.family}"` }}>
                    {options.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </label>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

const COLOR_NAME: Record<string, string> = { paper: "Nền giấy", ink: "Mực chính", accent: "Màu nhấn", soft: "Màu phụ", deep: "Màu đậm", card: "Thẻ", sky: "Trời", sun: "Nắng", night: "Đêm", berry: "Quả mọng", gold: "Vàng", leaf: "Lá", pink: "Hồng" };
const FONT_ROLE: Record<string, string> = { display: "Chữ tiêu đề", body: "Chữ nội dung", caps: "Chữ in hoa", script: "Chữ thảo", mono: "Chữ monogram", italic: "Chữ nghiêng", hand: "Chữ viết tay" };

/* ───────────── add elements ───────────── */

const DECOR = ["sparkles", "divider-flourish", "laurel-pair", "rose-sprig", "branch-eucalyptus", "wreath-botanical", "monogram-ring", "corner-fan", "moon-stars", "confetti", "balloons", "firework", "champagne", "lotus", "peach-blossom", "lantern", "song-hy", "auspicious-cloud", "snowflake", "pine-branch", "ribbon-banner", "house-key", "grad-cap", "waves", "deco-steps", "sunburst"];

export function AddPanel({ allowed, used, max, onAddText, onAddDecor, onAddPhoto }: { allowed: string[]; used: number; max: number; onAddText: () => void; onAddDecor: (orn: string) => void; onAddPhoto: () => void }) {
  const left = Math.max(0, max - used);
  return (
    <div>
      <PanelTitle hint={max ? `Còn có thể thêm ${left}/${max} phần tử.` : undefined}>Thêm vào thiệp</PanelTitle>
      {!allowed.length || !max ? <p className="text-sm text-muted">Mẫu này giữ nguyên bố cục gốc; bạn chỉ cần thay nội dung.</p> : null}
      <div className="space-y-2">
        {allowed.includes("text") ? <button type="button" disabled={!left} onClick={onAddText} className="w-full rounded-[2px] border border-line px-4 py-3 text-left text-sm hover:border-ink disabled:opacity-40">+ Dòng chữ</button> : null}
        {allowed.includes("image") ? <button type="button" disabled={!left} onClick={onAddPhoto} className="w-full rounded-[2px] border border-line px-4 py-3 text-left text-sm hover:border-ink disabled:opacity-40">+ Khung ảnh</button> : null}
      </div>
      {allowed.includes("decor") ? (
        <>
          <h3 className="eyebrow mb-3 mt-8">Hoạ tiết</h3>
          <ul className="grid grid-cols-3 gap-2">
            {DECOR.map((id) => {
              const o = getOrnament(`orn:${id}`);
              if (!o) return null;
              return (
                <li key={id}>
                  <button type="button" disabled={!left} onClick={() => onAddDecor(id)} title={o.name} className="grid aspect-square w-full place-items-center rounded-[2px] border border-line bg-card p-2 hover:border-ink disabled:opacity-40">
                    <OrnamentSvg ornament={o} colors={{ ink: "#2e3a2f", accent: "#b08d57", fill: "#f6f1e7" }} className="size-full" />
                    <span className="sr-only">{o.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </div>
  );
}

/* ───────────── envelope ───────────── */

const ENVELOPES = ["#E5DCCB", "#F4EFE6", "#E8CFC8", "#1D2240", "#1B2A4A", "#B23A3A", "#26201A", "#D9D6D2", "#2F3B2F", "#9E1B1E"];
const SEALS = ["#7A1F2B", "#B08D57", "#C9A45C", "#B5747A", "#8C9196", "#1E3B2F", "#2B2340", "#F4EFE6"];

export function EnvelopePanel({ experience, onChange }: { experience: Experience3D; onChange: (e: Experience3D) => void }) {
  const env = experience.envelope;
  if (!env) return <p className="text-sm text-muted">Mẫu này không có phong bì 3D.</p>;
  const set = (patch: Partial<typeof env>) => onChange({ ...experience, envelope: { ...env, ...patch } });
  return (
    <div>
      <PanelTitle hint="Khách mời sẽ mở phong bì này khi nhận thiệp online.">Phong bì 3D</PanelTitle>
      <h3 className="eyebrow mb-3">Màu phong bì</h3>
      <Swatches colors={ENVELOPES} value={env.color} onChange={(c) => set({ color: c })} />
      <h3 className="eyebrow mb-3 mt-8">Niêm phong</h3>
      <div className="mb-3 flex gap-2 text-sm">
        {(["wax", "sticker", "string-tie", "none"] as const).map((t) => (
          <button key={t} type="button" onClick={() => set({ seal: { ...env.seal, type: t } })} aria-pressed={env.seal.type === t} className={`rounded-full border px-3 py-1 ${env.seal.type === t ? "border-ink bg-ink text-paper" : "border-line"}`}>
            {{ wax: "Sáp", sticker: "Tem dán", "string-tie": "Dây buộc", none: "Không", ribbon: "Ruy băng" }[t]}
          </button>
        ))}
      </div>
      {env.seal.type !== "none" ? <Swatches colors={SEALS} value={env.seal.color} onChange={(c) => set({ seal: { ...env.seal, color: c } })} /> : null}
    </div>
  );
}

function Swatches({ colors, value, onChange }: { colors: string[]; value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {colors.map((c) => (
        <button key={c} type="button" onClick={() => onChange(c)} aria-label={c} aria-pressed={value.toLowerCase() === c.toLowerCase()} className={`size-8 rounded-full border border-ink/15 ring-offset-2 ring-offset-paper ${value.toLowerCase() === c.toLowerCase() ? "ring-2 ring-ink" : ""}`} style={{ background: c }} />
      ))}
      <label className="relative size-8 cursor-pointer overflow-hidden rounded-full border border-dashed border-ink/40" title="Màu tuỳ chọn">
        <input type="color" value={value.slice(0, 7)} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
        <span className="grid size-full place-items-center text-xs">+</span>
      </label>
    </div>
  );
}
