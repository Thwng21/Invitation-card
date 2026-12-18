"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";

type Lookup = { orderCode: string; orderStatus: string; paymentStatus: string } | null;

/**
 * Shown after the provider redirects back. The order is marked paid only by
 * the provider's server notification, so we poll until it lands.
 */
export function PaymentResult({ reference, providerSaysOk }: { reference: string; providerSaysOk: boolean }) {
  const [data, setData] = useState<Lookup | undefined>(undefined);
  const [tries, setTries] = useState(0);
  const valid = /^[A-Z0-9]{8,40}$/.test(reference);

  useEffect(() => {
    if (!valid) return;
    let stop = false;
    const tick = async (n: number) => {
      const r = await api<Lookup>(`/payments/lookup?ref=${reference}`).catch(() => null);
      if (stop) return;
      setData(r);
      setTries(n);
      const settled = r && r.paymentStatus !== "PENDING";
      if (!settled && n < 10) setTimeout(() => tick(n + 1), 3000);
    };
    void tick(1);
    return () => {
      stop = true;
    };
  }, [reference, valid]);

  if (!valid) return <Message title="Không tìm thấy giao dịch" body="Đường dẫn kết quả thanh toán không hợp lệ." cta={{ href: "/tai-khoan/don-hang", label: "Xem đơn hàng của tôi" }} />;
  if (data === undefined) return <p className="text-muted">Đang kiểm tra giao dịch…</p>;
  if (!data) return <Message title="Không tìm thấy giao dịch" body="Chúng tôi không tìm thấy giao dịch này." cta={{ href: "/tai-khoan/don-hang", label: "Xem đơn hàng của tôi" }} />;

  const href = `/tai-khoan/don-hang/${data.orderCode}`;
  if (data.paymentStatus === "SUCCEEDED") return <Message ok title="Thanh toán thành công" body={`Đơn hàng ${data.orderCode} đã được xác nhận. Email xác nhận đã được gửi tới bạn.`} cta={{ href, label: "Xem đơn hàng" }} />;
  if (data.paymentStatus === "PENDING") {
    return tries >= 10 ? (
      <Message title="Đang chờ xác nhận từ cổng thanh toán" body={providerSaysOk ? "Giao dịch có vẻ đã thành công nhưng chúng tôi chưa nhận được xác nhận cuối cùng. Đơn hàng sẽ tự cập nhật trong ít phút." : "Chúng tôi chưa nhận được kết quả giao dịch."} cta={{ href, label: "Xem đơn hàng" }} />
    ) : (
      <div className="text-center">
        <span className="mx-auto block size-10 animate-spin rounded-full border-2 border-line border-t-ink" aria-hidden />
        <p className="mt-6 font-display text-2xl">Đang xác nhận thanh toán…</p>
        <p className="mt-2 text-sm text-muted">Vui lòng không đóng trang này.</p>
      </div>
    );
  }
  return <Message title="Thanh toán chưa thành công" body="Giao dịch đã bị huỷ hoặc không thành công. Bạn có thể thử lại với phương thức khác. Đơn hàng vẫn được giữ trong 48 giờ." cta={{ href, label: "Thử thanh toán lại" }} />;
}

function Message({ title, body, cta, ok }: { title: string; body: string; cta: { href: string; label: string }; ok?: boolean }) {
  return (
    <div className="max-w-lg text-center">
      <span className={`mx-auto grid size-16 place-items-center rounded-full text-2xl ${ok ? "bg-sage/15 text-sage" : "bg-oxblood/10 text-oxblood"}`} aria-hidden>{ok ? "✓" : "!"}</span>
      <h1 className="mt-6 font-display text-4xl">{title}</h1>
      <p className="mt-3 text-ink-soft">{body}</p>
      <Link href={cta.href} className="mt-8 inline-flex rounded-full bg-ink px-6 py-3 text-sm text-paper hover:bg-oxblood">{cta.label}</Link>
    </div>
  );
}
