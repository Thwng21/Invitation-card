"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import type { CartLine, CartView as Cart } from "@/lib/api/commerce-types";
import { formatVnd } from "@/lib/site";
import { DesignCanvas } from "@/components/design/DesignCanvas";

export function CartView({ initial }: { initial: Cart }) {
  const router = useRouter();
  const [cart, setCart] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState("");

  const run = async (key: string, fn: () => Promise<unknown>, reload = true) => {
    setBusy(key);
    setError(null);
    try {
      const res = await fn();
      if (reload) setCart(res && typeof res === "object" && "items" in res ? (res as Cart) : await api<Cart>("/cart"));
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  if (!cart.items.length) {
    return (
      <div className="py-20 text-center">
        <p className="font-display text-3xl">Giỏ hàng đang trống</p>
        <p className="mt-3 text-ink-soft">Chọn một mẫu thiệp, cá nhân hoá rồi quay lại đây để đặt in hoặc mua thiệp online.</p>
        <Link href="/thiep" className="mt-8 inline-flex rounded-full bg-ink px-6 py-3 text-sm text-paper hover:bg-oxblood">Khám phá mẫu thiệp</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
      <ul className="divide-y divide-line border-y border-line">
        {cart.items.map((it) => (
          <Line key={it.id} it={it} busy={busy === it.id} onQty={(q) => run(it.id, () => api(`/cart/items/${it.id}`, { method: "PATCH", json: { quantity: q } }))} onRemove={() => run(it.id, () => api(`/cart/items/${it.id}`, { method: "DELETE" }))} />
        ))}
      </ul>

      <aside className="h-fit rounded-[2px] bg-card p-6 lg:sticky lg:top-28">
        <h2 className="font-display text-2xl">Tóm tắt đơn hàng</h2>
        <dl className="mt-5 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-ink-soft">Tạm tính</dt><dd>{formatVnd(cart.totals.subtotal)}</dd></div>
          {cart.totals.discount ? <div className="flex justify-between text-sage"><dt>Giảm giá</dt><dd>−{formatVnd(cart.totals.discount)}</dd></div> : null}
          {cart.hasPhysical ? <div className="flex justify-between"><dt className="text-ink-soft">Vận chuyển</dt><dd>{cart.totals.shipping ? formatVnd(cart.totals.shipping) : "Miễn phí"}</dd></div> : null}
          <div className="flex justify-between border-t border-line pt-3 text-base"><dt>Tổng cộng</dt><dd className="font-display text-2xl">{formatVnd(cart.totals.grandTotal)}</dd></div>
        </dl>

        <div className="mt-6">
          {cart.coupon ? (
            <div className="flex items-center justify-between rounded-[2px] border border-dashed border-line px-3 py-2 text-sm">
              <span>
                Mã <span className="font-medium">{cart.coupon.code}</span>
                {cart.coupon.problem ? <span className="block text-xs text-oxblood">{cart.coupon.problem}</span> : cart.coupon.description ? <span className="block text-xs text-muted">{cart.coupon.description}</span> : null}
              </span>
              <button type="button" className="text-xs text-muted underline" onClick={() => run("coupon", () => api<Cart>("/cart/coupon", { method: "DELETE" }))}>Bỏ</button>
            </div>
          ) : (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (code.trim()) void run("coupon", () => api<Cart>("/cart/coupon", { method: "POST", json: { code } }));
              }}
            >
              <label htmlFor="coupon" className="sr-only">Mã giảm giá</label>
              <input id="coupon" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Mã giảm giá" className="field min-w-0 flex-1 py-2 text-sm uppercase" />
              <button type="submit" disabled={busy === "coupon"} className="rounded-full border border-ink px-4 text-sm hover:bg-ink hover:text-paper disabled:opacity-50">Áp dụng</button>
            </form>
          )}
        </div>

        {error ? <p role="alert" className="mt-4 text-sm text-oxblood">{error}</p> : null}
        <Link href="/thanh-toan" aria-disabled={!cart.canCheckout} className={`mt-6 flex justify-center rounded-full px-6 py-3.5 text-sm ${cart.canCheckout ? "bg-ink text-paper hover:bg-oxblood" : "pointer-events-none bg-ink/30 text-paper"}`}>
          Tiến hành thanh toán
        </Link>
        {!cart.canCheckout ? <p className="mt-2 text-center text-xs text-oxblood">Vui lòng điều chỉnh các sản phẩm được đánh dấu.</p> : null}
        {cart.hasPhysical && cart.totals.shipping ? <p className="mt-3 text-center text-xs text-muted">Miễn phí vận chuyển cho đơn thiệp in từ {formatVnd(2_000_000)}.</p> : null}
      </aside>
    </div>
  );
}

function Line({ it, busy, onQty, onRemove }: { it: CartLine; busy: boolean; onQty: (q: number) => void; onRemove: () => void }) {
  const [qty, setQty] = useState(it.quantity);
  const physical = it.product.type === "PHYSICAL";
  const opts = it.line?.options ?? [];
  return (
    <li className={`flex gap-5 py-6 ${busy ? "opacity-60" : ""}`}>
      <div className="w-28 shrink-0 sm:w-36">
        {it.design?.preview ? <DesignCanvas doc={it.design.preview} pageIndex={0} assets={{}} showPlaceholders={false} className="shadow-md" /> : <div className="aspect-[3/4] bg-paper-deep" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">{physical ? "Thiệp in" : "Thiệp online"}</p>
            <h3 className="mt-1 font-display text-xl">{it.product.template.name}</h3>
            {it.design ? <Link href={`/thiet-ke/${it.design.id}`} className="text-sm text-ink-soft link-underline">{it.design.title}</Link> : null}
          </div>
          <p className="font-display text-xl">{it.line ? formatVnd(it.line.lineTotal) : "—"}</p>
        </div>
        {physical && opts.length ? <p className="mt-2 text-[0.8125rem] text-muted">{opts.map((o) => o.name).join(" · ")}</p> : null}
        {!physical ? <p className="mt-2 text-[0.8125rem] text-muted">Trang thiệp online, link & QR riêng cho từng khách, xác nhận tham dự, thống kê.</p> : null}
        {it.problem ? <p className="mt-2 text-sm text-oxblood">{it.problem}</p> : null}
        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
          {physical ? (
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (qty !== it.quantity) onQty(qty);
              }}
            >
              <label htmlFor={`q-${it.id}`} className="text-ink-soft">Số lượng</label>
              <input id={`q-${it.id}`} type="number" min={it.product.minQuantity} max={5000} step={10} value={qty} onChange={(e) => setQty(Number(e.target.value) || 0)} onBlur={() => qty !== it.quantity && onQty(qty)} className="w-24 rounded-[2px] border border-line bg-paper px-2 py-1" />
              {it.line ? <span className="text-xs text-muted">{formatVnd(it.line.unitPrice)}/thiệp{it.line.setupFees ? ` + ${formatVnd(it.line.setupFees)} phí một lần` : ""}</span> : null}
            </form>
          ) : null}
          <button type="button" onClick={onRemove} className="text-muted underline hover:text-oxblood">Xoá</button>
        </div>
      </div>
    </li>
  );
}
