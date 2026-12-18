import { Suspense } from "react";
import type { Metadata } from "next";
import { apiAsUser } from "@/lib/api/server";
import { requireUser } from "@/lib/session";
import type { CartView as Cart } from "@/lib/api/commerce-types";
import { CartView } from "@/components/commerce/CartView";

export const metadata: Metadata = { title: "Giỏ hàng", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-32 md:px-10">
      <p className="eyebrow">Giỏ hàng</p>
      <h1 className="mt-3 font-display text-4xl md:text-5xl">Thiệp của bạn</h1>
      <div className="mt-10">
        <Suspense fallback={<p className="py-16 text-center text-muted">Đang tải giỏ hàng…</p>}>
          <Load />
        </Suspense>
      </div>
    </div>
  );
}

async function Load() {
  await requireUser("/gio-hang");
  const cart = await apiAsUser<Cart>("/cart");
  return <CartView initial={cart} />;
}
