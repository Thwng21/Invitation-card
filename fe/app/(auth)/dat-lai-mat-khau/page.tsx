import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Đặt lại mật khẩu", robots: { index: false } };

export default function Page() {
  return (
    <AuthShell eyebrow="Khôi phục tài khoản" title="Đặt mật khẩu mới" ornament="orn:monogram-ring">
      <Suspense>
        <ResetForm />
      </Suspense>
    </AuthShell>
  );
}
