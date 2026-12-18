import { Suspense } from "react";
import type { Metadata } from "next";
import { PaymentResult } from "@/components/commerce/PaymentResult";

export const metadata: Metadata = { title: "Kết quả thanh toán", robots: { index: false } };

export default function ResultPage({ searchParams }: PageProps<"/thanh-toan/ket-qua">) {
  return (
    <div className="mx-auto grid min-h-[70vh] max-w-[1440px] place-items-center px-5 pb-20 pt-32 md:px-10">
      <Suspense fallback={<p className="text-muted">Đang kiểm tra giao dịch…</p>}>
        <Read searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Read({ searchParams }: { searchParams: PageProps<"/thanh-toan/ket-qua">["searchParams"] }) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  // VNPay returns vnp_TxnRef / vnp_ResponseCode; MoMo returns orderId / resultCode.
  const ref = one("vnp_TxnRef") ?? one("orderId") ?? "";
  const providerSaysOk = one("vnp_ResponseCode") === "00" || one("resultCode") === "0";
  return <PaymentResult reference={ref} providerSaysOk={providerSaysOk} />;
}
