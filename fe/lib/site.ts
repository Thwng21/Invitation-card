/** Brand constants used across the site. Change the name here to rebrand. */
export const SITE = {
  name: "Thiệp Mời",
  mark: "Atelier",
  tagline: "Thiệp mời được thiết kế như một tác phẩm",
  description:
    "Xưởng thiết kế thiệp mời cao cấp: thiệp in thủ công, thiệp online kể chuyện điện ảnh và trải nghiệm 3D cho đám cưới, tốt nghiệp, sinh nhật và mọi dịp quan trọng.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  email: "hello@thiepmoi.vn",
} as const;

export const NAV = [
  { href: "/thiep", label: "Bộ sưu tập" },
  { href: "/thiep?format=print", label: "Thiệp in" },
  { href: "/thiep?format=story", label: "Thiệp kể chuyện" },
  { href: "/thiep?format=3d", label: "Trải nghiệm 3D" },
  { href: "/blog", label: "Tạp chí" },
] as const;

export function formatVnd(amount: number | null | undefined): string {
  if (amount == null) return "—";
  return new Intl.NumberFormat("vi-VN").format(amount) + " ₫";
}
