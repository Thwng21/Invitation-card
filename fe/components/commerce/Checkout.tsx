"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import type { CartView, PaymentNext, PaymentProviderInfo } from "@/lib/api/commerce-types";
import { formatVnd } from "@/lib/site";
import { AddressBook, type Address } from "@/components/account/AddressBook";

export function Checkout({ cart, addresses, providers }: { cart: CartView; addresses: Address[]; providers: PaymentProviderInfo[] }) {
  const router = useRouter();
  const enabled = providers.filter((p) => p.enabled);
  const [provider, setProvider] = useState<PaymentProviderInfo["id"] | null>(enabled[0]?.id ?? null);
  const [addressId, setAddressId] = useState<string | undefined>(addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!provider) return;
    if (cart.hasPhysical && !addressId) return setError("Vui lòng chọn hoặc thêm địa chỉ giao hàng");
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ code: string; next: PaymentNext }>("/checkout", { method: "POST", json: { provider, addressId: cart.hasPhysical ? addressId : undefined, note: note || undefined } });
      if (res.next.kind === "redirect") window.location.assign(res.next.url);
      else router.push(`/tai-khoan/don-hang/${res.code}${res.next.kind === "bank" ? "?thanh-toan=chuyen-khoan" : "?thanh-toan=thanh-cong"}`);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-12">
        {cart.hasPhysical ? (
          <section>
            <h2 className="font-display text-2xl">1. Địa chỉ giao thiệp in</h2>
            <p className="mt-1 text-sm text-ink-soft">Chọn địa chỉ nhận hàng, hoặc thêm địa chỉ mới.</p>
            <div className="mt-5">
              <AddressBook initial={addresses} selectedId={addressId} onSelect={(a) => setAddressId(a.id)} />
            </div>
          </section>
        ) : null}

        <section>
          <h2 className="font-display text-2xl">{cart.hasPhysical ? "2." : "1."} Phương thức thanh toán</h2>
          {enabled.length ? (
            <div className="mt-5 space-y-2">
              {providers.map((p) => (
                <label key={p.id} className={`flex items-center gap-4 rounded-[2px] border p-4 transition ${!p.enabled ? "cursor-not-allowed opacity-45" : "cursor-pointer"} ${provider === p.id ? "border-ink bg-card" : "border-line"}`}>
                  <input type="radio" name="provider" disabled={!p.enabled} checked={provider === p.id} onChange={() => setProvider(p.id)} className="accent-[var(--color-ink)]" />
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-paper-deep text-xs font-semibold">{p.id === "VNPAY" ? "VN" : p.id === "MOMO" ? "Mo" : "CK"}</span>
                  <span className="flex-1">
                    <span className="block font-medium">{p.name}</span>
                    <span className="text-[0.8125rem] text-muted">{p.enabled ? p.description : "Tạm thời chưa hỗ trợ"}</span>
                  </span>
                </label>
              ))}
            </div>
          ) : (
            <p role="alert" className="mt-4 rounded-[2px] border border-oxblood/30 bg-oxblood/5 p-4 text-sm">
              Cửa hàng chưa kích hoạt phương thức thanh toán nào. Vui lòng liên hệ chúng tôi để hoàn tất đơn hàng.
            </p>
          )}
        </section>

        <section>
          <label htmlFor="note" className="font-display text-2xl">Ghi chú cho chúng tôi</label>
          <textarea id="note" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="Ví dụ: cần nhận thiệp trước ngày 10/11, gọi trước khi giao…" className="field mt-4 min-h-24 w-full" />
        </section>
      </div>

      <aside className="h-fit rounded-[2px] bg-card p-6 lg:sticky lg:top-28">
        <h2 className="font-display text-2xl">Đơn hàng</h2>
        <ul className="mt-4 space-y-3 text-sm">
          {cart.items.map((it) => (
            <li key={it.id} className="flex justify-between gap-3">
              <span>
                {it.product.template.name} · {it.product.type === "PHYSICAL" ? `In ${it.quantity} thiệp` : "Thiệp online"}
                {it.design ? <span className="block text-xs text-muted">{it.design.title}</span> : null}
              </span>
              <span className="shrink-0">{formatVnd(it.line?.lineTotal ?? 0)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-ink-soft">Tạm tính</dt><dd>{formatVnd(cart.totals.subtotal)}</dd></div>
          {cart.totals.discount ? <div className="flex justify-between text-sage"><dt>Giảm giá {cart.coupon?.code}</dt><dd>−{formatVnd(cart.totals.discount)}</dd></div> : null}
          {cart.hasPhysical ? <div className="flex justify-between"><dt className="text-ink-soft">Vận chuyển</dt><dd>{cart.totals.shipping ? formatVnd(cart.totals.shipping) : "Miễn phí"}</dd></div> : null}
          <div className="flex justify-between border-t border-line pt-3 text-base"><dt>Tổng thanh toán</dt><dd className="font-display text-2xl">{formatVnd(cart.totals.grandTotal)}</dd></div>
        </dl>
        {error ? <p role="alert" className="mt-4 text-sm text-oxblood">{error}</p> : null}
        <button type="button" onClick={submit} disabled={busy || !provider || !cart.canCheckout} className="mt-6 w-full rounded-full bg-ink px-6 py-3.5 text-sm text-paper hover:bg-oxblood disabled:opacity-40">
          {busy ? "Đang tạo đơn…" : `Đặt hàng · ${formatVnd(cart.totals.grandTotal)}`}
        </button>
        <p className="mt-3 text-center text-xs text-muted">
          Bằng việc đặt hàng, bạn đồng ý với <Link href="/chinh-sach/dieu-khoan" className="underline">điều khoản</Link> và <Link href="/chinh-sach/doi-tra" className="underline">chính sách đổi trả</Link>.
        </p>
      </aside>
    </div>
  );
}
