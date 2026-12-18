import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { apiAsUser, apiPublic } from "@/lib/api/server";
import { requireUser } from "@/lib/session";
import type { CartView, PaymentProviderInfo } from "@/lib/api/commerce-types";
import type { Address } from "@/components/account/AddressBook";
import { Checkout } from "@/components/commerce/Checkout";

export const metadata: Metadata = { title: "Thanh toán", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-32 md:px-10">
      <Link href="/gio-hang" className="text-sm text-muted link-underline">← Giỏ hàng</Link>
      <h1 className="mt-4 font-display text-4xl md:text-5xl">Thanh toán</h1>
      <div className="mt-10">
        <Suspense fallback={<p className="py-16 text-center text-muted">Đang chuẩn bị…</p>}>
          <Load />
        </Suspense>
      </div>
    </div>
  );
}

async function Load() {
  await requireUser("/thanh-toan");
  const [cart, addresses, providers] = await Promise.all([
    apiAsUser<CartView>("/cart"),
    apiAsUser<Address[]>("/me/addresses"),
    apiPublic<PaymentProviderInfo[]>("/payments/providers", { cache: "no-store" }),
  ]);
  if (!cart.items.length) redirect("/gio-hang");
  return <Checkout cart={cart} addresses={addresses} providers={providers} />;
}
