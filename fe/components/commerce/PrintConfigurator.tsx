"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import type { PrintOption, Product } from "@/lib/api/types";
import { formatVnd } from "@/lib/site";

export type PrintSelection = { PAPER?: string; THICKNESS?: string; SIZE?: string; PRINT_METHOD?: string; ENVELOPE?: string; FINISHING?: string[] };
export type Quote = { quantity: number; unitPrice: number; baseUnitPrice: number; setupFees: number; lineTotal: number; leadTimeDays: number; options: { kind: string; code: string; name: string; unitSurcharge: number; setupFee: number }[] };

const KINDS: { kind: Exclude<PrintOption["kind"], "FINISHING">; label: string }[] = [
  { kind: "SIZE", label: "Kích thước" },
  { kind: "PAPER", label: "Chất liệu giấy" },
  { kind: "THICKNESS", label: "Độ dày" },
  { kind: "PRINT_METHOD", label: "Phương pháp in" },
  { kind: "ENVELOPE", label: "Phong bì" },
];

export function defaultSelection(options: PrintOption[]): PrintSelection {
  const sel: PrintSelection = {};
  for (const { kind } of KINDS) {
    const o = options.find((x) => x.kind === kind && x.isDefault) ?? options.find((x) => x.kind === kind);
    if (o) sel[kind] = o.code;
  }
  sel.FINISHING = options.filter((x) => x.kind === "FINISHING" && x.isDefault).map((x) => x.code);
  return sel;
}

/**
 * Quantity + print options with a live quote from the API: the price shown is
 * exactly what the cart and checkout will charge.
 */
export function PrintConfigurator({ product, initial, onChange }: { product: Product; initial?: { quantity: number; options?: PrintSelection }; onChange?: (v: { quantity: number; options: PrintSelection; quote: Quote | null }) => void }) {
  const [quantity, setQuantity] = useState(initial?.quantity ?? Math.max(product.minQuantity, 100));
  const [sel, setSel] = useState<PrintSelection>(() => ({ ...defaultSelection(product.printOptions), ...initial?.options }));
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const byKind = useMemo(() => Object.groupBy(product.printOptions, (o) => o.kind), [product.printOptions]);

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      api<Quote>("/cart/quote", { method: "POST", json: { productId: product.id, quantity, options: sel }, signal: ctrl.signal })
        .then((q) => {
          setQuote(q);
          setError(null);
          onChange?.({ quantity, options: sel, quote: q });
        })
        .catch((e) => {
          if (ctrl.signal.aborted) return;
          setQuote(null);
          setError(errorMessage(e));
          onChange?.({ quantity, options: sel, quote: null });
        });
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
    // onChange intentionally excluded: callers pass inline callbacks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id, quantity, sel]);

  const presets = [50, 100, 150, 200, 300, 500].filter((n) => n >= product.minQuantity);

  return (
    <div className="space-y-7">
      <fieldset>
        <legend className="eyebrow mb-3">Số lượng thiệp</legend>
        <div className="flex flex-wrap items-center gap-2">
          {presets.map((n) => (
            <button key={n} type="button" onClick={() => setQuantity(n)} aria-pressed={quantity === n} className={`rounded-full border px-4 py-1.5 text-sm ${quantity === n ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`}>{n}</button>
          ))}
          <label className="ml-1 flex items-center gap-2 text-sm">
            <span className="sr-only">Số lượng khác</span>
            <input type="number" min={product.minQuantity} max={5000} step={10} value={quantity} onChange={(e) => setQuantity(Math.max(1, Math.min(5000, Number(e.target.value) || 0)))} className="w-24 rounded-[2px] border border-line bg-card px-3 py-1.5 text-sm" />
            <span className="text-muted">thiệp · tối thiểu {product.minQuantity}</span>
          </label>
        </div>
        {product.priceTiers.length > 1 ? (
          <p className="mt-2 text-[0.75rem] text-muted">
            Giá giảm theo số lượng: {product.priceTiers.map((t) => `từ ${t.minQuantity}: ${formatVnd(t.unitPrice)}`).join(" · ")}
          </p>
        ) : null}
      </fieldset>

      {KINDS.map(({ kind, label }) => {
        const list = byKind[kind] ?? [];
        if (!list.length) return null;
        return (
          <fieldset key={kind}>
            <legend className="eyebrow mb-3">{label}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {list.map((o) => (
                <label key={o.code} className={`flex cursor-pointer items-start gap-3 rounded-[2px] border p-3 text-sm transition ${sel[kind] === o.code ? "border-ink bg-card" : "border-line hover:border-ink/50"}`}>
                  <input type="radio" name={kind} className="mt-1 accent-[var(--color-ink)]" checked={sel[kind] === o.code} onChange={() => setSel((s) => ({ ...s, [kind]: o.code }))} />
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-2">
                      <span className="font-medium">{o.name}</span>
                      <OptionPrice o={o} />
                    </span>
                    {o.description ? <span className="mt-0.5 block text-[0.75rem] text-muted">{o.description}</span> : null}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}

      {byKind.FINISHING?.length ? (
        <fieldset>
          <legend className="eyebrow mb-3">Gia công thêm</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {byKind.FINISHING.map((o) => {
              const on = sel.FINISHING?.includes(o.code) ?? false;
              return (
                <label key={o.code} className={`flex cursor-pointer items-start gap-3 rounded-[2px] border p-3 text-sm transition ${on ? "border-ink bg-card" : "border-line hover:border-ink/50"}`}>
                  <input type="checkbox" className="mt-1 accent-[var(--color-ink)]" checked={on} onChange={() => setSel((s) => ({ ...s, FINISHING: on ? (s.FINISHING ?? []).filter((c) => c !== o.code) : [...(s.FINISHING ?? []), o.code] }))} />
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-2">
                      <span className="font-medium">{o.name}</span>
                      <OptionPrice o={o} />
                    </span>
                    {o.description ? <span className="mt-0.5 block text-[0.75rem] text-muted">{o.description}</span> : null}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      <div className="rounded-[2px] bg-paper-deep p-5" aria-live="polite">
        {error ? (
          <p className="text-sm text-oxblood">{error}</p>
        ) : quote ? (
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between"><dt className="text-ink-soft">Đơn giá</dt><dd>{formatVnd(quote.unitPrice)} × {quote.quantity}</dd></div>
            {quote.setupFees ? <div className="flex justify-between"><dt className="text-ink-soft">Phí khuôn/chuẩn bị (một lần)</dt><dd>{formatVnd(quote.setupFees)}</dd></div> : null}
            <div className="flex justify-between border-t border-line pt-2 text-base"><dt>Tạm tính</dt><dd className="font-medium">{formatVnd(quote.lineTotal)}</dd></div>
            <div className="flex justify-between text-[0.75rem] text-muted"><dt>Thời gian sản xuất dự kiến</dt><dd>{quote.leadTimeDays} ngày làm việc sau khi duyệt bản in</dd></div>
          </dl>
        ) : (
          <p className="text-sm text-muted">Đang tính giá…</p>
        )}
      </div>
    </div>
  );
}

function OptionPrice({ o }: { o: PrintOption }) {
  if (!o.unitSurcharge && !o.setupFee) return <span className="shrink-0 text-[0.75rem] text-muted">Đã gồm</span>;
  return (
    <span className="shrink-0 text-right text-[0.75rem] text-ink-soft">
      {o.unitSurcharge ? `+${formatVnd(o.unitSurcharge)}/thiệp` : null}
      {o.unitSurcharge && o.setupFee ? <br /> : null}
      {o.setupFee ? `+${formatVnd(o.setupFee)} một lần` : null}
    </span>
  );
}
