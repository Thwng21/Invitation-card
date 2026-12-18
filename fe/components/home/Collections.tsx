import Link from "next/link";
import type { HomeData } from "@/lib/api/types";
import { DesignCanvas } from "@/components/design/DesignCanvas";
import { Reveal } from "@/components/ui/Reveal";
import { Arrow } from "@/components/ui/Button";

/** Curated collections as editorial spreads: copy on one side, a fanned stack of cards on the other. */
export function Collections({ collections }: { collections: HomeData["collections"] }) {
  const list = collections.filter((c) => c.items.length > 0);
  if (list.length === 0) return null;
  return (
    <section className="mx-auto max-w-[1440px] px-5 py-28 md:px-10 md:py-36" aria-labelledby="collections-title">
      <p className="eyebrow" id="collections-title">Bộ sưu tập tuyển chọn</p>
      <div className="mt-12 space-y-28">
        {list.map((c, i) => (
          <Reveal key={c.slug} className={`grid items-center gap-12 lg:grid-cols-2 ${i % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}>
            <div>
              <h3 className="text-title">{c.title}</h3>
              {c.subtitle ? <p className="mt-4 font-serif text-2xl italic text-ink-soft">{c.subtitle}</p> : null}
              {c.story ? <p className="mt-6 max-w-md text-ink-soft">{c.story}</p> : null}
              <Link href={`/thiep?collection=${c.slug}`} className="group mt-8 inline-flex items-center gap-3 text-sm link-underline">
                Khám phá bộ sưu tập <Arrow />
              </Link>
            </div>
            <Link href={`/thiep?collection=${c.slug}`} className="group relative mx-auto block h-[26rem] w-full max-w-lg" aria-label={`Bộ sưu tập ${c.title}`}>
              {c.items.slice(0, 3).map((t, k) => (
                <div
                  key={t.id}
                  className="absolute left-1/2 top-1/2 w-[46%] transition-transform duration-[1.2s] ease-[var(--ease-out-expo)]"
                  style={{ transform: `translate(-50%, -50%) translateX(${(k - 1) * 34}%) rotate(${(k - 1) * 7}deg)`, zIndex: k === 1 ? 3 : 1 }}
                >
                  {t.preview ? <DesignCanvas doc={t.preview} className="shadow-[var(--shadow-lift)]" /> : null}
                </div>
              ))}
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
