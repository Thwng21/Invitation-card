import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Tạo tài khoản", robots: { index: false } };

export default function Page() {
  return (
    <AuthShell eyebrow="Bắt đầu" title={<>Tạo tài khoản <em className="italic text-oxblood">của bạn</em></>} intro="Lưu thiết kế, gửi thiệp cho từng khách và theo dõi xác nhận tham dự ở một nơi." ornament="orn:laurel-pair">
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
