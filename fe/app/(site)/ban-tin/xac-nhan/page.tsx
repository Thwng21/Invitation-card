import { Suspense } from "react";
import type { Metadata } from "next";
import { ConfirmNewsletter } from "./ConfirmNewsletter";

export const metadata: Metadata = { title: "Xác nhận đăng ký", robots: { index: false } };

export default function Page() {
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-2xl flex-col justify-center px-5 pt-32 pb-24 text-center">
      <p className="eyebrow">Thư từ xưởng</p>
      <Suspense fallback={<p className="mt-6 font-serif text-2xl italic text-muted">Đang xác nhận…</p>}>
        <ConfirmNewsletter />
      </Suspense>
    </section>
  );
}
