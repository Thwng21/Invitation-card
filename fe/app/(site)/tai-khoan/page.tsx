import Link from "next/link";
import { Suspense } from "react";
import { getSessionUser } from "@/lib/session";
import { apiAsUserOrNull } from "@/lib/api/server";
import { ResendVerification } from "@/components/account/ResendVerification";

type Overview = { designs: number; invitations: number; orders: number; favorites: number; pendingRsvps: number };

export default function AccountHome() {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse rounded bg-ink/5" />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const [user, stats] = await Promise.all([getSessionUser(), apiAsUserOrNull<Overview>("/me/overview")]);
  if (!user) return null;
  const tiles = [
    { href: "/tai-khoan/thiet-ke", label: "Thiết kế", value: stats?.designs ?? 0, hint: "bản nháp & hoàn thiện" },
    { href: "/tai-khoan/thiep-moi", label: "Thiệp mời", value: stats?.invitations ?? 0, hint: "đang gửi cho khách" },
    { href: "/tai-khoan/don-hang", label: "Đơn hàng", value: stats?.orders ?? 0, hint: "in & kỹ thuật số" },
    { href: "/yeu-thich", label: "Yêu thích", value: stats?.favorites ?? 0, hint: "mẫu đã lưu" },
  ];
  return (
    <div>
      <p className="eyebrow">Tổng quan</p>
      <h1 className="mt-3 text-title">Xin chào, <em className="italic text-oxblood">{user.fullName.split(" ").slice(-1)[0]}</em></h1>
      {!user.emailVerified ? (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[2px] border border-gold/40 bg-gold/10 px-5 py-4 text-sm">
          <p>Email <strong>{user.email}</strong> chưa được xác minh. Bạn cần xác minh để gửi thiệp cho khách.</p>
          <ResendVerification />
        </div>
      ) : null}
      <ul className="mt-10 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((t) => (
          <li key={t.href}>
            <Link href={t.href} className="block rounded-[2px] border border-line bg-card p-6 transition hover:border-ink">
              <p className="eyebrow">{t.label}</p>
              <p className="mt-4 font-display text-5xl">{t.value}</p>
              <p className="mt-1 text-sm text-muted">{t.hint}</p>
            </Link>
          </li>
        ))}
      </ul>
      {stats?.pendingRsvps ? (
        <p className="mt-8 text-sm text-ink-soft">
          Có <strong>{stats.pendingRsvps}</strong> khách chưa phản hồi. <Link href="/tai-khoan/thiep-moi" className="link-underline text-ink">Xem và gửi nhắc nhở →</Link>
        </p>
      ) : null}
      <div className="mt-14 rounded-[2px] bg-paper-deep p-8">
        <p className="font-display text-3xl">Bắt đầu một thiết kế mới</p>
        <p className="mt-2 max-w-lg text-ink-soft">Chọn một mẫu trong bộ sưu tập, tuỳ chỉnh và lưu tự động. Bạn có thể quay lại bất cứ lúc nào.</p>
        <Link href="/thiep" className="mt-6 inline-block link-underline">Đến bộ sưu tập →</Link>
      </div>
    </div>
  );
}
