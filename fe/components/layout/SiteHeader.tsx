import Link from "next/link";
import { Suspense } from "react";
import { NAV } from "@/lib/site";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { HeaderAccount, HeaderAccountFallback } from "./HeaderAccount";
import { HeaderShell } from "./HeaderShell";

export function SiteHeader() {
  return (
    <HeaderShell>
      <div className="mx-auto flex h-[4.25rem] max-w-[1440px] items-center gap-8 px-5 md:px-10">
        <Logo />
        <nav aria-label="Điều hướng chính" className="hidden flex-1 items-center justify-center gap-8 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="link-underline py-1 text-[0.8125rem] tracking-wide text-ink-soft hover:text-ink">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <Link href="/thiep" aria-label="Tìm kiếm mẫu thiệp" className="grid size-10 place-items-center rounded-full hover:bg-ink/5">
            <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={1.4}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
          </Link>
          <Suspense fallback={<HeaderAccountFallback />}>
            <HeaderAccount />
          </Suspense>
          <Suspense fallback={null}><MobileMenu /></Suspense>
        </div>
      </div>
    </HeaderShell>
  );
}
