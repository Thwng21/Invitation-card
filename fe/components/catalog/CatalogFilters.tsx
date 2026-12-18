"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { Category } from "@/lib/api/types";
import { STYLE_LABEL } from "@/lib/catalog-labels";

const FORMATS = [
  { value: "", label: "Mọi định dạng" },
  { value: "print", label: "Thiệp in" },
  { value: "digital", label: "Thiệp online" },
  { value: "story", label: "Kể chuyện" },
  { value: "3d", label: "Trải nghiệm 3D" },
];

const SORTS = [
  { value: "trending", label: "Được yêu thích nhất" },
  { value: "newest", label: "Mới nhất" },
  { value: "price-asc", label: "Giá tăng dần" },
  { value: "price-desc", label: "Giá giảm dần" },
  { value: "favorites", label: "Nhiều lượt lưu" },
];

const PRICE = [
  { value: "", label: "Mọi mức giá" },
  { value: "0-300000", label: "Dưới 300.000 ₫" },
  { value: "300000-500000", label: "300.000 – 500.000 ₫" },
  { value: "500000-", label: "Trên 500.000 ₫" },
];



/** URL-driven filters: every state is a shareable link and works with back/forward. */
export function CatalogFilters({ categories, styles }: { categories: Category[]; styles: { value: string; count: number }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page");
    start(() => router.push(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  };

  // Debounced search.
  useEffect(() => {
    const current = params.get("q") ?? "";
    if (q === current) return;
    const t = setTimeout(() => update({ q: q.trim() || null }), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const category = params.get("category") ?? "";
  const priceKey = params.get("priceMin") || params.get("priceMax") ? `${params.get("priceMin") ?? ""}-${params.get("priceMax") ?? ""}`.replace(/^-/, "0-") : "";
  const select = "h-10 rounded-full border border-line bg-card px-4 pr-8 text-sm outline-none focus-visible:border-ink";
  const activeStyle = params.get("style");

  return (
    <div className={`space-y-5 transition-opacity ${pending ? "opacity-60" : ""}`} aria-busy={pending}>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
        <Chip active={!category} onClick={() => update({ category: null })}>Tất cả</Chip>
        {categories.map((c) => (
          <Chip key={c.slug} active={category === c.slug} onClick={() => update({ category: c.slug })}>
            {c.name.replace(/^Thiệp /, "").replace(/^./, (s) => s.toUpperCase())}
            <span className="ml-1.5 text-[0.6875rem] opacity-60">{c.templateCount}</span>
          </Chip>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-[14rem] flex-1 md:max-w-xs">
          <span className="sr-only">Tìm mẫu thiệp</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên, phong cách…" className="h-10 w-full rounded-full border border-line bg-card pl-10 pr-4 text-sm outline-none focus-visible:border-ink" />
          <svg viewBox="0 0 24 24" className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden><circle cx="11" cy="11" r="6" /><path d="m20 20-4.5-4.5" /></svg>
        </label>
        <select aria-label="Định dạng" className={select} value={params.get("format") ?? ""} onChange={(e) => update({ format: e.target.value || null })}>
          {FORMATS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <select
          aria-label="Khoảng giá"
          className={select}
          value={PRICE.some((p) => p.value === priceKey) ? priceKey : ""}
          onChange={(e) => {
            const [min, max] = e.target.value.split("-");
            update({ priceMin: min && min !== "0" ? min : null, priceMax: max || null });
          }}
        >
          {PRICE.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <label className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-card px-4 text-sm">
          <input type="checkbox" className="accent-[var(--color-oxblood)]" checked={params.get("exclusive") === "true"} onChange={(e) => update({ exclusive: e.target.checked ? "true" : null })} />
          Độc quyền
        </label>
        <select aria-label="Sắp xếp" className={`${select} md:ml-auto`} value={params.get("sort") ?? "trending"} onChange={(e) => update({ sort: e.target.value === "trending" ? null : e.target.value })}>
          {SORTS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
      {styles.length ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="eyebrow mr-1">Phong cách</span>
          {styles.map((s) => (
            <button key={s.value} type="button" onClick={() => update({ style: activeStyle === s.value ? null : s.value })} aria-pressed={activeStyle === s.value} className={`rounded-full px-3 py-1 transition ${activeStyle === s.value ? "bg-oxblood text-paper" : "text-ink-soft hover:bg-ink/5"}`}>
              {STYLE_LABEL[s.value] ?? s.value} <span className="opacity-60">{s.count}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm transition ${active ? "border-ink bg-ink text-paper" : "border-line bg-card text-ink-soft hover:border-ink"}`}>
      {children}
    </button>
  );
}
