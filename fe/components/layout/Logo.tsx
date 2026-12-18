import Link from "next/link";
import { SITE } from "@/lib/site";

export function Logo({ tone = "ink" }: { tone?: "ink" | "paper" }) {
  return (
    <Link href="/" aria-label={`${SITE.name} — trang chủ`} className={`group inline-flex items-baseline gap-2 ${tone === "paper" ? "text-paper" : "text-ink"}`}>
      <span className="font-display text-[1.6rem] italic leading-none tracking-[-0.03em]" style={{ fontVariationSettings: '"opsz" 144, "SOFT" 100' }}>
        {SITE.name}
      </span>
      <span className="eyebrow !text-[0.58rem] !tracking-[0.34em] opacity-70 transition-opacity group-hover:opacity-100" style={{ color: "currentColor" }}>
        {SITE.mark}
      </span>
    </Link>
  );
}
