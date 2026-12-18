import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Đăng nhập", robots: { index: false } };

export default function Page() {
  return (
    <AuthShell eyebrow="Chào mừng trở lại" title={<>Đăng nhập vào <em className="italic text-oxblood">xưởng</em></>} intro="Tiếp tục với các thiết kế đang dang dở, đơn hàng và danh sách khách mời của bạn.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
