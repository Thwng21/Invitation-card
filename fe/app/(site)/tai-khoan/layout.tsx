import { Suspense } from "react";
import type { Metadata } from "next";
import { requireUser, isStaff } from "@/lib/session";
import { AccountNav } from "@/components/account/AccountNav";

export const metadata: Metadata = { title: "Tài khoản", robots: { index: false } };

const ITEMS = [
  { href: "/tai-khoan", label: "Tổng quan" },
  { href: "/tai-khoan/thiet-ke", label: "Thiết kế của tôi" },
  { href: "/tai-khoan/thiep-moi", label: "Thiệp mời & khách" },
  { href: "/tai-khoan/don-hang", label: "Đơn hàng" },
  { href: "/yeu-thich", label: "Yêu thích" },
  { href: "/tai-khoan/ho-so", label: "Hồ sơ & bảo mật" },
  { href: "/tai-khoan/dia-chi", label: "Sổ địa chỉ" },
];

export default function AccountLayout({ children }: LayoutProps<"/tai-khoan">) {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-24 pt-28 md:px-10">
      <Suspense fallback={<div className="h-64 animate-pulse rounded bg-ink/5" />}>
        <Gate>{children}</Gate>
      </Suspense>
    </div>
  );
}

async function Gate({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/tai-khoan");
  return (
    <div className="grid gap-10 lg:grid-cols-[14rem_1fr]">
      <aside className="lg:sticky lg:top-28 lg:h-fit">
        <p className="eyebrow mb-4 hidden lg:block">{user.fullName}</p>
        <AccountNav items={ITEMS} staffLink={isStaff(user) ? { href: "/admin", label: "Trang quản trị →" } : undefined} />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
