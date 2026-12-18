import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { getCategories, getTemplates } from "@/lib/api/public-data";
import { CatalogFilters } from "@/components/catalog/CatalogFilters";
import { TemplateCardView } from "@/components/catalog/TemplateCardView";

export const metadata: Metadata = {
  title: "Bộ sưu tập thiệp mời",
  description: "Thiệp cưới, sinh nhật, tốt nghiệp, sự kiện doanh nghiệp… mỗi mẫu là một thiết kế riêng: in thủ công, thiệp online kể chuyện và trải nghiệm 3D.",
};

const ALLOWED = ["q", "category", "collection", "format", "style", "exclusive", "priceMin", "priceMax", "sort", "page"];

export default function CatalogPage({ searchParams }: PageProps<"/thiep">) {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-32 md:px-10">
      <Suspense fallback={<CatalogSkeleton />}>
        <Catalog searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Catalog({ searchParams }: { searchParams: PageProps<"/thiep">["searchParams"] }) {
  const sp = await searchParams;
  const query = new URLSearchParams();
  for (const k of ALLOWED) {
    const v = sp[k];
    if (typeof v === "string" && v) query.set(k, v);
  }
  query.set("limit", "24");
  query.sort();
  const [categories, list] = await Promise.all([getCategories(), getTemplates(query.toString())]);
  const category = categories.find((c) => c.slug === query.get("category"));
  const page = list.page;

  const pageHref = (p: number) => {
    const next = new URLSearchParams(query);
    next.delete("limit");
    if (p > 1) next.set("page", String(p));
    else next.delete("page");
    return `/thiep${next.size ? `?${next}` : ""}`;
  };

  return (
    <>
      <header className="max-w-3xl">
        <p className="eyebrow">{category ? "Danh mục" : "Bộ sưu tập"}</p>
        <h1 className="mt-4 text-display">{category ? category.name : <>Mọi tấm thiệp, <em className="italic text-oxblood">một xưởng</em></>}</h1>
        <p className="mt-5 max-w-xl text-lg text-ink-soft">{category?.tagline ?? "Mỗi mẫu được vẽ riêng: bố cục, cặp chữ, bảng màu và hoạ tiết của riêng nó. Chọn một mẫu, cá nhân hoá, rồi in hoặc gửi online."}</p>
      </header>
      <div className="mt-12">
        <CatalogFilters categories={categories} styles={list.facets.styles} />
      </div>
      <p className="mt-8 text-sm text-muted" role="status">{list.total} mẫu thiệp</p>
      {list.items.length ? (
        <ul className="mt-6 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {list.items.map((t, i) => (
            <li key={t.id}>
              <TemplateCardView t={t} priority={i < 4} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-10 rounded-[2px] border border-dashed border-line px-6 py-20 text-center">
          <p className="font-display text-3xl">Chưa có mẫu phù hợp</p>
          <p className="mt-3 text-ink-soft">Thử bỏ bớt bộ lọc, hoặc <Link href="/thiep?category=custom" className="link-underline">thiết kế theo yêu cầu</Link>.</p>
        </div>
      )}
      {list.pageCount > 1 ? (
        <nav aria-label="Phân trang" className="mt-16 flex items-center justify-center gap-2">
          {page > 1 ? <Link href={pageHref(page - 1)} className="rounded-full border border-line px-4 py-2 text-sm hover:border-ink">← Trước</Link> : null}
          {Array.from({ length: list.pageCount }, (_, i) => i + 1).map((p) => (
            <Link key={p} href={pageHref(p)} aria-current={p === page ? "page" : undefined} className={`grid size-10 place-items-center rounded-full text-sm ${p === page ? "bg-ink text-paper" : "hover:bg-ink/5"}`}>{p}</Link>
          ))}
          {page < list.pageCount ? <Link href={pageHref(page + 1)} className="rounded-full border border-line px-4 py-2 text-sm hover:border-ink">Sau →</Link> : null}
        </nav>
      ) : null}
    </>
  );
}

function CatalogSkeleton() {
  return (
    <div>
      <div className="h-40 max-w-2xl animate-pulse rounded bg-ink/5" />
      <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded bg-ink/5" />)}
      </div>
    </div>
  );
}
