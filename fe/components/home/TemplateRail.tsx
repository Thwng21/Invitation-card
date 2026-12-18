import Link from "next/link";
import type { TemplateCard } from "@/lib/api/types";
import { TemplateCardView } from "@/components/catalog/TemplateCardView";
import { Reveal } from "@/components/ui/Reveal";
import { Arrow } from "@/components/ui/Button";

export function TemplateRail({ eyebrow, title, items, href, dark = false }: { eyebrow: string; title: React.ReactNode; items: TemplateCard[]; href: string; dark?: boolean }) {
  if (items.length === 0) return null;
  return (
    <section className={dark ? "bg-paper-deep" : ""}>
      <div className="mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-32">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <p className="eyebrow">{eyebrow}</p>
            <h2 className="mt-4 text-title">{title}</h2>
          </Reveal>
          <Link href={href} className="group inline-flex items-center gap-3 text-sm link-underline">
            Xem tất cả <Arrow />
          </Link>
        </div>
        <ul className="mt-14 grid grid-cols-1 gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((t, i) => (
            <Reveal as="li" key={t.id} delay={(i % 4) * 0.07}>
              <TemplateCardView t={t} priority={i < 2} />
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
