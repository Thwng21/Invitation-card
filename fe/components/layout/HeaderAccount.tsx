import Link from "next/link";
import { apiAsUserOrNull } from "@/lib/api/server";
import type { SessionUser } from "@/lib/api/types";

const iconBtn = "relative grid size-10 place-items-center rounded-full hover:bg-ink/5";

/** Per-visitor part of the header (streams in after the static shell). */
export async function HeaderAccount() {
  const [user, cart] = await Promise.all([
    apiAsUserOrNull<SessionUser>("/auth/me").catch(() => null),
    apiAsUserOrNull<{ itemCount: number }>("/cart/summary").catch(() => null),
  ]);
  return (
    <>
      <Link href="/yeu-thich" aria-label="Mẫu yêu thích" className={`${iconBtn} hidden sm:grid`}>
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={1.4}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" /></svg>
      </Link>
      <Link href="/gio-hang" aria-label={`Giỏ hàng${cart?.itemCount ? `, ${cart.itemCount} sản phẩm` : ""}`} className={iconBtn}>
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={1.4}><path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
        {cart?.itemCount ? <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-oxblood px-1 text-[0.625rem] leading-4 text-paper">{cart.itemCount}</span> : null}
      </Link>
      {user ? (
        <Link href={user.role === "CUSTOMER" ? "/tai-khoan" : "/tai-khoan"} className="ml-1 hidden items-center gap-2 rounded-full border border-line py-1 pl-1 pr-3 text-[0.8125rem] hover:border-ink sm:flex" aria-label="Tài khoản của tôi">
          <span className="grid size-7 place-items-center rounded-full bg-ink font-display text-xs italic text-paper">{initials(user.fullName)}</span>
          {user.fullName.split(" ").slice(-1)[0]}
        </Link>
      ) : (
        <Link href="/dang-nhap" className="ml-2 hidden text-[0.8125rem] tracking-wide link-underline sm:inline">
          Đăng nhập
        </Link>
      )}
    </>
  );
}

export function HeaderAccountFallback() {
  return <span className="ml-2 hidden h-4 w-16 animate-pulse rounded bg-ink/5 sm:block" />;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return (parts.length > 1 ? parts[parts.length - 1][0] : parts[0][0])?.toUpperCase() ?? "?";
}
