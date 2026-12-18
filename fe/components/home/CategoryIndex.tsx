import Link from "next/link";
import type { Category } from "@/lib/api/types";
import { CATEGORY_ORNAMENT } from "@/lib/design/category-art";
import { getOrnament, OrnamentSvg } from "@/components/design/ornaments";
import { Reveal } from "@/components/ui/Reveal";

/** "Thiệp cưới" → "Cưới": the category word alone, capitalised. */
function shortName(name: string) {
  const s = name.replace(/^Thiệp\s+/i, "");
  return s.charAt(0).toLocaleUpperCase("vi") + s.slice(1);
}

/** Tile rhythm: a repeating, asymmetric editorial grid (12 columns). */
const SPANS = ["lg:col-span-5 lg:row-span-2", "lg:col-span-4", "lg:col-span-3", "lg:col-span-3", "lg:col-span-4", "lg:col-span-4", "lg:col-span-4", "lg:col-span-4"];

export function CategoryIndex({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return null;
  return (
    <section className="mx-auto max-w-[1440px] px-5 py-28 md:px-10 md:py-36" aria-labelledby="categories-title">
      <div className="grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-end">
        <Reveal>
          <p className="eyebrow">Mười sáu dịp, mười sáu ngôn ngữ</p>
          <h2 id="categories-title" className="mt-5 text-title">
            Mỗi dịp lễ có <em className="italic text-oxblood">giọng nói</em> của riêng nó
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="max-w-md text-ink-soft lg:ml-auto">
            Đám cưới cần sự trang trọng, sinh nhật cần niềm vui, sự kiện doanh nghiệp cần sự chỉn chu. Mỗi danh mục có bảng màu, kiểu chữ và nhịp chuyển động riêng.
          </p>
        </Reveal>
      </div>

      <ul className="mt-16 grid auto-rows-[minmax(13rem,auto)] grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
        {categories.map((c, i) => {
          const [bg, fg, accent] = c.identity?.palette ?? ["#ede5d6", "#1d1a16", "#7a1f2b"];
          const orn = getOrnament(CATEGORY_ORNAMENT[c.slug] ?? "orn:monogram-ring");
          const big = i % 8 === 0;
          return (
            <Reveal as="li" key={c.slug} delay={(i % 4) * 0.06} className={SPANS[i % SPANS.length]}>
              <Link
                href={`/thiep?category=${c.slug}`}
                className="group relative flex h-full min-h-[13rem] flex-col justify-between overflow-hidden rounded-[2px] p-6 transition-[transform] duration-700 ease-[var(--ease-out-expo)] hover:-translate-y-1"
                style={{ background: bg, color: fg }}
              >
                {orn ? (
                  <OrnamentSvg
                    ornament={orn}
                    colors={{ ink: accent, accent: fg, fill: "transparent" }}
                    className={`pointer-events-none absolute -right-6 ${big ? "bottom-6 w-[62%]" : "-bottom-4 w-[46%]"} opacity-80 transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:-translate-y-2 group-hover:rotate-[-4deg]`}
                  />
                ) : null}
                <div className="relative flex items-start justify-between gap-4">
                  <span className="text-[0.6875rem] tracking-[0.24em] uppercase opacity-60">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-[0.75rem] opacity-70">{c.templateCount > 0 ? `${c.templateCount} mẫu` : "Sắp ra mắt"}</span>
                </div>
                <div className="relative max-w-[70%]">
                  <h3 className={`font-display leading-[0.95] ${big ? "text-5xl md:text-6xl" : "text-3xl"}`}>{shortName(c.name)}</h3>
                  {c.tagline ? <p className={`mt-3 font-serif italic opacity-80 ${big ? "text-xl" : "text-base"}`}>{c.tagline}</p> : null}
                </div>
              </Link>
            </Reveal>
          );
        })}
      </ul>
    </section>
  );
}
