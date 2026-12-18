"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api/client";

export type AccountNavItem = { href: string; label: string };

export function AccountNav({ items, staffLink }: { items: AccountNavItem[]; staffLink?: AccountNavItem }) {
  const pathname = usePathname();
  const router = useRouter();
  const logout = async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/");
    router.refresh();
  };
  return (
    <nav aria-label="Tài khoản" className="flex gap-1 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
      {items.map((i) => {
        const active = i.href === "/tai-khoan" ? pathname === i.href : pathname.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm transition lg:rounded-[2px] ${active ? "bg-ink text-paper" : "text-ink-soft hover:bg-ink/5"}`}>
            {i.label}
          </Link>
        );
      })}
      {staffLink ? (
        <Link href={staffLink.href} className="whitespace-nowrap rounded-full px-4 py-2 text-sm text-oxblood hover:bg-oxblood/5 lg:mt-4 lg:rounded-[2px]">{staffLink.label}</Link>
      ) : null}
      <button type="button" onClick={logout} className="whitespace-nowrap rounded-full px-4 py-2 text-left text-sm text-muted hover:bg-ink/5 lg:mt-4 lg:rounded-[2px]">Đăng xuất</button>
    </nav>
  );
}
