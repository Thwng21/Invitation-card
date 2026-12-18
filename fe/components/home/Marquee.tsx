import type { Category } from "@/lib/api/types";

/** Editorial ticker of occasions, between the hero and the index. */
export function Marquee({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return null;
  const items = [...categories, ...categories];
  return (
    <div className="overflow-hidden border-y border-line bg-paper py-5" aria-hidden>
      <div className="flex w-max animate-marquee gap-10 motion-reduce:animate-none">
        {items.map((c, i) => (
          <span key={i} className="flex items-center gap-10 whitespace-nowrap font-display text-3xl italic text-ink/85">
            {c.name}
            <span className="inline-block size-1.5 rotate-45 bg-oxblood" />
          </span>
        ))}
      </div>
    </div>
  );
}
