import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotForm } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Quên mật khẩu", robots: { index: false } };

export default function Page() {
  return (
    <AuthShell eyebrow="Khôi phục tài khoản" title="Quên mật khẩu?" intro="Nhập email bạn đã dùng để đăng ký, chúng tôi sẽ gửi liên kết đặt mật khẩu mới." ornament="orn:monogram-ring">
      <ForgotForm />
    </AuthShell>
  );
}
