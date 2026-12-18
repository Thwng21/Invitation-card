import { Suspense } from "react";
import { getSessionUser } from "@/lib/session";
import { apiAsUserOrNull } from "@/lib/api/server";
import { PasswordForm, ProfileForm, SessionsPanel } from "@/components/account/ProfileForms";

type SessionRow = { id: string; userAgent: string | null; ipAddress: string | null; createdAt: string };

export default function ProfilePage() {
  return (
    <div>
      <p className="eyebrow">Tài khoản</p>
      <h1 className="mt-3 text-title">Hồ sơ & bảo mật</h1>
      <Suspense fallback={<div className="mt-10 h-64 animate-pulse rounded bg-ink/5" />}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  const [user, sessions] = await Promise.all([getSessionUser(), apiAsUserOrNull<SessionRow[]>("/me/sessions")]);
  if (!user) return null;
  return (
    <div className="mt-10 grid gap-12 xl:grid-cols-2">
      <section className="rounded-[2px] border border-line bg-card p-8">
        <h2 className="font-display text-2xl">Thông tin cá nhân</h2>
        <ProfileForm user={user} />
      </section>
      <section className="rounded-[2px] border border-line bg-card p-8">
        <h2 className="font-display text-2xl">Đổi mật khẩu</h2>
        <PasswordForm />
      </section>
      <section className="rounded-[2px] border border-line bg-card p-8 xl:col-span-2">
        <h2 className="font-display text-2xl">Thiết bị đang đăng nhập</h2>
        <SessionsPanel sessions={sessions ?? []} />
      </section>
    </div>
  );
}
