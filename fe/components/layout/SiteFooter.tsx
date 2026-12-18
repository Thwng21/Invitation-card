import Link from "next/link";
import { SITE } from "@/lib/site";
import { Logo } from "./Logo";

const COLUMNS = [
  {
    title: "Khám phá",
    links: [
      { href: "/thiep?category=wedding", label: "Thiệp cưới" },
      { href: "/thiep?category=graduation", label: "Thiệp tốt nghiệp" },
      { href: "/thiep?category=birthday", label: "Thiệp sinh nhật" },
      { href: "/thiep?category=corporate-event", label: "Sự kiện doanh nghiệp" },
      { href: "/thiep", label: "Tất cả bộ sưu tập" },
    ],
  },
  {
    title: "Trải nghiệm",
    links: [
      { href: "/thiep?format=print", label: "Thiệp in thủ công" },
      { href: "/thiep?format=story", label: "Thiệp kể chuyện" },
      { href: "/thiep?format=3d", label: "Phong bì 3D" },
      { href: "/blog", label: "Tạp chí" },
    ],
  },
  {
    title: "Hỗ trợ",
    links: [
      { href: "/tai-khoan", label: "Tài khoản" },
      { href: "/tai-khoan/don-hang", label: "Theo dõi đơn hàng" },
      { href: "/huong-dan", label: "Hướng dẫn & câu hỏi" },
      { href: "/chinh-sach", label: "Chính sách & bảo mật" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="grain relative mt-0 bg-night text-paper/80">
      <div className="mx-auto max-w-[1440px] px-5 pb-10 pt-24 md:px-10">
        <div className="grid gap-16 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <Logo tone="paper" />
            <p className="mt-6 max-w-sm font-serif text-xl italic leading-relaxed text-paper/70">
              “Một tấm thiệp đẹp không chỉ báo tin. Nó mở đầu cho ký ức.”
            </p>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {COLUMNS.map((c) => (
              <div key={c.title}>
                <p className="eyebrow !text-paper/45">{c.title}</p>
                <ul className="mt-5 space-y-3 text-sm">
                  {c.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="link-underline hover:text-paper">{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-24 select-none overflow-hidden" aria-hidden>
          <p className="whitespace-nowrap font-display text-[18vw] italic leading-[0.8] tracking-[-0.05em] text-paper/[0.06]">{SITE.name}</p>
        </div>
        <div className="mt-6 flex flex-col justify-between gap-4 border-t border-paper/10 pt-6 text-xs text-paper/45 sm:flex-row">
          <p>© {COPYRIGHT_YEAR} {SITE.name} {SITE.mark}. Thiết kế & in tại Việt Nam.</p>
          <p><a className="link-underline" href={`mailto:${SITE.email}`}>{SITE.email}</a></p>
        </div>
      </div>
    </footer>
  );
}

// Fixed at build time: prerendered pages must not read the clock.
const COPYRIGHT_YEAR = 2026;
