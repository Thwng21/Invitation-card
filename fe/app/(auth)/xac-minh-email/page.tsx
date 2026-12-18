import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { VerifyEmail } from "@/components/auth/AuthForms";

export const metadata: Metadata = { title: "Xác minh email", robots: { index: false } };

export default function Page() {
  return (
    <AuthShell eyebrow="Tài khoản" title="Xác minh email" ornament="orn:sparkles">
      <Suspense>
        <VerifyEmail />
      </Suspense>
    </AuthShell>
  );
}
