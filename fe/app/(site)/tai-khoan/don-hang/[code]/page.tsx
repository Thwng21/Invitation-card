import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { apiAsUserOrNull, apiPublic } from "@/lib/api/server";
import { ORDER_STATUS, PRINT_STATUS, type OrderDetail, type PaymentProviderInfo } from "@/lib/api/commerce-types";
import { formatVnd } from "@/lib/site";
import { DesignCanvas } from "@/components/design/DesignCanvas";
import { OrderActions, ApproveProof } from "@/components/commerce/OrderActions";

export default function OrderPage({ params, searchParams }: PageProps<"/tai-khoan/don-hang/[code]">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded bg-ink/5" />}>
      <Detail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const date = (s: string) => new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(s));

async function Detail({ params, searchParams }: Pick<PageProps<"/tai-khoan/don-hang/[code]">, "params" | "searchParams">) {
  const { code } = await params;
  const sp = await searchParams;
  if (!/^TM-[0-9A-Z-]{6,20}$/.test(code)) notFound();
  const [order, providers] = await Promise.all([apiAsUserOrNull<OrderDetail>(`/orders/${code}`), apiPublic<PaymentProviderInfo[]>("/payments/providers", { cache: "no-store" })]);
  if (!order) notFound();
  const status = ORDER_STATUS[order.status];
  const justPaid = sp["thanh-toan"] === "thanh-cong" && order.paidAt;
  const addr = order.shippingAddress;

  return (
    <div>
      <Link href="/tai-khoan/don-hang" className="text-sm text-muted link-underline">← Đơn hàng</Link>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <h1 className="text-title">{order.code}</h1>
        <span className={`rounded-full px-3 py-1 text-sm ${status.tone}`}>{status.label}</span>
      </div>
      <p className="mt-2 text-sm text-muted">Đặt lúc {date(order.placedAt)}{order.paidAt ? ` · Thanh toán lúc ${date(order.paidAt)}` : ""}</p>

      {justPaid ? <p role="status" className="mt-6 rounded-[2px] bg-sage/10 p-4 text-sm text-sage">Cảm ơn bạn! Đơn hàng đã được xác nhận.</p> : null}

      {order.bank ? (
        <section className="mt-8 grid gap-6 rounded-[2px] border border-ink bg-card p-6 md:grid-cols-[auto_1fr]">
          {order.bank.qrUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={order.bank.qrUrl} alt="Mã VietQR chuyển khoản" width={220} height={220} className="mx-auto rounded bg-white p-2" />
          ) : null}
          <div>
            <p className="eyebrow">Chuyển khoản ngân hàng</p>
            <h2 className="mt-2 font-display text-2xl">Quét mã hoặc chuyển khoản theo thông tin sau</h2>
            <dl className="mt-4 grid grid-cols-[9rem_1fr] gap-y-2 text-sm">
              <dt className="text-muted">Ngân hàng</dt><dd>{order.bank.bankName}</dd>
              <dt className="text-muted">Số tài khoản</dt><dd className="font-medium tracking-wide">{order.bank.accountNo}</dd>
              <dt className="text-muted">Chủ tài khoản</dt><dd>{order.bank.accountName}</dd>
              <dt className="text-muted">Số tiền</dt><dd className="font-medium">{formatVnd(order.bank.amount)}</dd>
              <dt className="text-muted">Nội dung</dt><dd className="font-medium tracking-wide">{order.bank.note}</dd>
            </dl>
            <p className="mt-4 text-[0.8125rem] text-ink-soft">Vui lòng ghi đúng nội dung chuyển khoản. Đơn hàng được xác nhận trong giờ làm việc (8:00–21:00), thường trong vòng 30 phút.</p>
          </div>
        </section>
      ) : null}

      {order.status === "PENDING_PAYMENT" ? <OrderActions code={order.code} providers={providers} /> : null}

      <div className="mt-10 grid gap-10 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section>
          <h2 className="font-display text-2xl">Sản phẩm</h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {order.items.map((it) => (
              <li key={it.id} className="flex gap-5 py-5">
                <div className="w-24 shrink-0">{it.design?.preview ? <DesignCanvas doc={it.design.preview} pageIndex={0} assets={{}} showPlaceholders={false} className="shadow" /> : null}</div>
                <div className="min-w-0 flex-1 text-sm">
                  <div className="flex justify-between gap-4">
                    <p className="font-medium">{it.name}</p>
                    <p>{formatVnd(it.lineTotal)}</p>
                  </div>
                  {it.design ? <p className="text-muted">{it.design.title}</p> : null}
                  {it.productType === "PHYSICAL" ? (
                    <>
                      <p className="mt-1 text-ink-soft">{it.quantity} thiệp × {formatVnd(it.unitPrice)}{it.setupFees ? ` + ${formatVnd(it.setupFees)} phí một lần` : ""}</p>
                      {it.configuration?.options?.length ? <p className="mt-1 text-xs text-muted">{it.configuration.options.map((o) => o.name).join(" · ")}</p> : null}
                      {it.printJob ? (
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          <span className="rounded-full bg-ink/5 px-3 py-1 text-xs">{PRINT_STATUS[it.printJob.status] ?? it.printJob.status}</span>
                          {it.printJob.status === "AWAITING_PROOF" && it.design ? (
                            <>
                              <Link href={`/thiet-ke/${it.design.id}/hoan-tat`} className="text-xs underline">Xem bản in</Link>
                              <ApproveProof code={order.code} itemId={it.id} />
                            </>
                          ) : null}
                        </div>
                      ) : null}
                    </>
                  ) : it.license ? (
                    <Link href={`/su-kien/moi?design=${it.design?.id ?? ""}`} className="mt-3 inline-flex rounded-full bg-ink px-4 py-1.5 text-xs text-paper hover:bg-oxblood">Gửi thiệp cho khách →</Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>

          <h2 className="mt-10 font-display text-2xl">Lịch sử</h2>
          <ol className="mt-4 space-y-3 border-l border-line pl-5 text-sm">
            {order.statusHistory.map((e) => (
              <li key={e.id} className="relative">
                <span className="absolute -left-[1.6rem] top-1.5 size-2 rounded-full bg-ink" aria-hidden />
                <span className="font-medium">{ORDER_STATUS[e.to]?.label ?? e.to}</span>
                <span className="ml-2 text-muted">{date(e.createdAt)}</span>
                {e.note ? <span className="block text-ink-soft">{e.note}</span> : null}
              </li>
            ))}
          </ol>
        </section>

        <aside className="space-y-6">
          <div className="rounded-[2px] bg-card p-5 text-sm">
            <dl className="space-y-2">
              <div className="flex justify-between"><dt className="text-ink-soft">Tạm tính</dt><dd>{formatVnd(order.subtotal)}</dd></div>
              {order.discountTotal ? <div className="flex justify-between text-sage"><dt>Giảm giá {order.coupon?.code}</dt><dd>−{formatVnd(order.discountTotal)}</dd></div> : null}
              <div className="flex justify-between"><dt className="text-ink-soft">Vận chuyển</dt><dd>{order.shippingFee ? formatVnd(order.shippingFee) : "Miễn phí"}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 text-base"><dt>Tổng cộng</dt><dd className="font-display text-xl">{formatVnd(order.grandTotal)}</dd></div>
            </dl>
          </div>
          {addr ? (
            <div className="rounded-[2px] bg-card p-5 text-sm">
              <p className="eyebrow">Giao đến</p>
              <p className="mt-2 font-medium">{addr.recipient} · {addr.phone}</p>
              <p className="text-ink-soft">{[addr.line1, addr.line2, addr.ward, addr.district, addr.province].filter(Boolean).join(", ")}</p>
            </div>
          ) : null}
          {order.shipments.length ? (
            <div className="rounded-[2px] bg-card p-5 text-sm">
              <p className="eyebrow">Vận chuyển</p>
              {order.shipments.map((s) => (
                <p key={s.id} className="mt-2">{s.carrier.toUpperCase()} {s.trackingNumber ? `· ${s.trackingNumber}` : ""} <span className="text-muted">({s.status})</span></p>
              ))}
            </div>
          ) : null}
          {order.payments.length ? (
            <div className="rounded-[2px] bg-card p-5 text-sm">
              <p className="eyebrow">Thanh toán</p>
              <ul className="mt-2 space-y-1">
                {order.payments.map((p) => (
                  <li key={p.id} className="flex justify-between gap-2">
                    <span>{p.provider === "BANK_TRANSFER" ? "Chuyển khoản" : p.provider === "VNPAY" ? "VNPay" : p.provider === "MOMO" ? "MoMo" : "Khác"}</span>
                    <span className="text-muted">{{ PENDING: "Đang chờ", SUCCEEDED: "Thành công", FAILED: "Thất bại", CANCELLED: "Đã huỷ", REFUNDED: "Đã hoàn", PARTIALLY_REFUNDED: "Hoàn một phần" }[p.status] ?? p.status}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
