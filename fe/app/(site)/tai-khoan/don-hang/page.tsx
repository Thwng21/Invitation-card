import Link from "next/link";
import { Suspense } from "react";
import { apiAsUser } from "@/lib/api/server";
import { ORDER_STATUS, type OrderSummary } from "@/lib/api/commerce-types";
import { formatVnd } from "@/lib/site";

export default function OrdersPage() {
  return (
    <div>
      <p className="eyebrow">Mua sắm</p>
      <h1 className="mt-3 text-title">Đơn hàng</h1>
      <Suspense fallback={<div className="mt-10 h-40 animate-pulse rounded bg-ink/5" />}>
        <List />
      </Suspense>
    </div>
  );
}

const date = (s: string) => new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(s));

async function List() {
  const orders = await apiAsUser<OrderSummary[]>("/orders");
  if (!orders.length) {
    return (
      <div className="mt-10 rounded-[2px] border border-dashed border-line p-10 text-center">
        <p className="font-display text-2xl">Bạn chưa có đơn hàng nào</p>
        <p className="mt-2 text-sm text-ink-soft">Đơn thiệp in và thiệp online bạn mua sẽ xuất hiện tại đây.</p>
        <Link href="/thiep" className="mt-6 inline-flex rounded-full bg-ink px-5 py-2.5 text-sm text-paper hover:bg-oxblood">Chọn mẫu thiệp</Link>
      </div>
    );
  }
  return (
    <ul className="mt-10 divide-y divide-line border-y border-line">
      {orders.map((o) => (
        <li key={o.id}>
          <Link href={`/tai-khoan/don-hang/${o.code}`} className="grid gap-2 py-5 transition hover:bg-card sm:grid-cols-[1fr_auto_auto] sm:items-center sm:gap-8 sm:px-3">
            <span>
              <span className="font-medium">{o.code}</span>
              <span className="ml-3 text-sm text-muted">{date(o.placedAt)}</span>
              <span className="mt-1 block text-sm text-ink-soft">{o.items.map((i) => `${i.name}${i.productType === "PHYSICAL" ? ` × ${i.quantity}` : ""}`).join(" · ")}</span>
            </span>
            <span className={`w-fit rounded-full px-3 py-1 text-xs ${ORDER_STATUS[o.status].tone}`}>{ORDER_STATUS[o.status].label}</span>
            <span className="font-display text-xl sm:text-right">{formatVnd(o.grandTotal)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
