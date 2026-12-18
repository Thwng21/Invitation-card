import Link from "next/link";
import type { TemplateCard } from "@/lib/api/types";
import { formatVnd } from "@/lib/site";
import { styleLabel } from "@/lib/catalog-labels";
import { DesignCanvas } from "@/components/design/DesignCanvas";
import { FavoriteButton } from "./FavoriteButton";

const FORMAT_LABEL: [keyof TemplateCard["formats"], string][] = [
  ["print", "In"],
  ["digital", "Online"],
  ["story", "Kể chuyện"],
  ["threeD", "3D"],
];

/**
 * Marketplace card. The artwork is the template's real published design,
 * rendered live, set on a backdrop tinted by the template's own palette.
 */
export function TemplateCardView({ t, priority = false, size = "md" }: { t: TemplateCard; priority?: boolean; size?: "md" | "lg" }) {
  const palette = t.preview?.tokens.colors ?? {};
  const backdrop = palette.paper ?? "#ede5d6";
  return (
    <article className="group relative">
      <Link href={`/mau/${t.slug}`} className="block" aria-label={`${t.name} — ${t.category.name}`}>
        <div className="relative grid aspect-[4/5] place-items-center overflow-hidden rounded-[2px] transition-[background] duration-700" style={{ background: `color-mix(in oklab, ${backdrop} 55%, #ede5d6)` }}>
          <div className={`relative ${size === "lg" ? "w-[64%]" : "w-[60%]"} transition-transform duration-[1.1s] ease-[var(--ease-out-expo)] group-hover:-translate-y-2 group-hover:rotate-[-1.2deg]`}>
            {t.preview ? (
              <DesignCanvas doc={t.preview} showPlaceholders className="shadow-[var(--shadow-paper)] transition-shadow duration-700 group-hover:shadow-[var(--shadow-lift)]" />
            ) : t.cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={t.cover.url} alt={t.cover.altText ?? t.name} loading={priority ? "eager" : "lazy"} className="w-full shadow-[var(--shadow-paper)]" />
            ) : null}
          </div>
          {t.isExclusive ? <span className="eyebrow absolute left-4 top-4 rounded-full bg-paper/85 px-3 py-1 !text-[0.58rem] !text-oxblood backdrop-blur">Độc quyền</span> : null}
          <div className="absolute bottom-3 left-4 flex gap-1.5 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
            {FORMAT_LABEL.filter(([k]) => t.formats[k]).map(([k, label]) => (
              <span key={k} className="rounded-full bg-paper/90 px-2.5 py-0.5 text-[0.6875rem] text-ink-soft backdrop-blur">{label}</span>
            ))}
          </div>
        </div>
        <div className="mt-4 flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-xl leading-tight">{t.name}</h3>
            <p className="mt-1 text-[0.8125rem] text-muted">{t.category.name}{t.styleTags[0] ? ` · ${styleLabel(t.styleTags[0])}` : ""}</p>
          </div>
          <p className="shrink-0 pt-1 text-[0.8125rem] text-ink-soft">{t.priceFrom != null ? <>từ {formatVnd(t.priceFrom)}</> : null}</p>
        </div>
      </Link>
      <FavoriteButton templateId={t.id} initial={t.isFavorite} className="absolute right-3 top-3" />
    </article>
  );
}
