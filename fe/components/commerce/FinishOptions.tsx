"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import type { Product } from "@/lib/api/types";
import { formatVnd } from "@/lib/site";
import { PrintConfigurator, type PrintSelection, type Quote } from "./PrintConfigurator";

/**
 * The "what next" choices after designing: send online (buy the digital
 * licence, or go straight to invitations if already owned) and/or order prints.
 */
export function FinishOptions({ designId, digital, physical, licensed, invitationHref }: { designId: string; digital: Product | null; physical: Product | null; licensed: boolean; invitationHref: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"online" | "print" | null>(digital ? "online" : physical ? "print" : null);
  const [print, setPrint] = useState<{ quantity: number; options: PrintSelection; quote: Quote | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const add = async (body: { productId: string; quantity: number; options?: PrintSelection }, then: "cart" | "stay") => {
    setBusy(true);
    setError(null);
    try {
      await api("/cart/items", { method: "POST", json: { ...body, designId } });
      window.dispatchEvent(new Event("cart:changed"));
      if (then === "cart") router.push("/gio-hang");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {digital ? (
        <section className={`rounded-[2px] border bg-card transition ${mode === "online" ? "border-ink" : "border-line"}`}>
          <button type="button" onClick={() => setMode("online")} className="flex w-full items-start justify-between gap-4 p-6 text-left">
            <span>
              <span className="eyebrow">Thiệp online</span>
              <span className="mt-2 block font-display text-2xl">Gửi thiệp qua đường link</span>
              <span className="mt-1 block text-sm text-ink-soft">Mỗi khách một đường link và mã QR riêng, mở phong bì 3D, trang kể chuyện, xác nhận tham dự và thống kê lượt xem.</span>
            </span>
            <span className="shrink-0 text-right font-display text-xl">{licensed ? <span className="text-sm text-sage">Đã sở hữu</span> : formatVnd(digital.basePrice)}</span>
          </button>
          {mode === "online" ? (
            <div className="border-t border-line p-6">
              {licensed ? (
                <Link href={invitationHref} className="inline-flex rounded-full bg-ink px-6 py-3 text-sm text-paper hover:bg-oxblood">Tạo trang thiệp & danh sách khách →</Link>
              ) : (
                <div className="flex flex-wrap gap-3">
                  <button type="button" disabled={busy} onClick={() => add({ productId: digital.id, quantity: 1 }, "cart")} className="rounded-full bg-ink px-6 py-3 text-sm text-paper hover:bg-oxblood disabled:opacity-50">Mua & thanh toán →</button>
                  <p className="self-center text-[0.8125rem] text-muted">Thanh toán một lần, dùng cho sự kiện này với số khách không giới hạn.</p>
                </div>
              )}
            </div>
          ) : null}
        </section>
      ) : null}

      {physical ? (
        <section className={`rounded-[2px] border bg-card transition ${mode === "print" ? "border-ink" : "border-line"}`}>
          <button type="button" onClick={() => setMode("print")} className="flex w-full items-start justify-between gap-4 p-6 text-left">
            <span>
              <span className="eyebrow">Thiệp in</span>
              <span className="mt-2 block font-display text-2xl">Đặt in & giao tận nơi</span>
              <span className="mt-1 block text-sm text-ink-soft">In trên giấy mỹ thuật với các tuỳ chọn ép kim, dập nổi, phong bì và sáp niêm phong. Bạn duyệt bản in trước khi chúng tôi bắt đầu.</span>
            </span>
            <span className="shrink-0 text-right text-sm text-ink-soft">từ <span className="font-display text-xl text-ink">{formatVnd(Math.min(physical.basePrice, ...physical.priceTiers.map((t) => t.unitPrice)))}</span>/thiệp</span>
          </button>
          {mode === "print" ? (
            <div className="border-t border-line p-6">
              <PrintConfigurator product={physical} onChange={setPrint} />
              <div className="mt-6 flex flex-wrap gap-3">
                <button type="button" disabled={busy || !print?.quote} onClick={() => print && add({ productId: physical.id, quantity: print.quantity, options: print.options }, "cart")} className="rounded-full bg-ink px-6 py-3 text-sm text-paper hover:bg-oxblood disabled:opacity-50">Thêm vào giỏ & thanh toán →</button>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {error ? <p role="alert" className="text-sm text-oxblood">{error}</p> : null}
    </div>
  );
}
