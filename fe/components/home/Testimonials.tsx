import type { Testimonial } from "@/lib/api/types";
import { Reveal } from "@/components/ui/Reveal";

/** Shown only when real, published testimonials exist. */
export function Testimonials({ items }: { items: Testimonial[] }) {
  if (items.length === 0) return null;
  const [lead, ...rest] = items;
  return (
    <section className="mx-auto max-w-[1440px] px-5 py-28 md:px-10 md:py-36" aria-labelledby="testimonials-title">
      <p className="eyebrow" id="testimonials-title">Lời kể từ khách hàng</p>
      <Reveal>
        <figure className="mt-10 max-w-5xl">
          <blockquote className="font-display text-[clamp(1.8rem,3.6vw,3.25rem)] leading-[1.12]">“{lead.quote}”</blockquote>
          <figcaption className="mt-8 text-sm text-muted">
            <span className="text-ink">{lead.authorName}</span>
            {lead.eventLabel ? <> · {lead.eventLabel}</> : null}
          </figcaption>
        </figure>
      </Reveal>
      {rest.length ? (
        <ul className="mt-20 grid gap-10 border-t border-line pt-12 md:grid-cols-3">
          {rest.map((t, i) => (
            <Reveal as="li" key={t.id} delay={i * 0.06}>
              <blockquote className="font-serif text-xl italic leading-relaxed text-ink-soft">“{t.quote}”</blockquote>
              <p className="mt-4 text-sm"><span>{t.authorName}</span>{t.eventLabel ? <span className="text-muted"> · {t.eventLabel}</span> : null}</p>
            </Reveal>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
