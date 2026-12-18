import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { getTemplate } from "@/lib/api/public-data";
import { formatVnd, SITE } from "@/lib/site";
import { TemplateShowcase } from "@/components/catalog/TemplateShowcase";
import { StartDesignButton } from "@/components/catalog/StartDesignButton";
import { FavoriteButton } from "@/components/catalog/FavoriteButton";
import { TemplateCardView } from "@/components/catalog/TemplateCardView";
import { STYLE_LABEL } from "@/lib/catalog-labels";
import type { PrintOption, TemplateDetail } from "@/lib/api/types";

export async function generateMetadata({ params }: PageProps<"/mau/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const t = await getTemplate(slug);
  if (!t) return { title: "Không tìm thấy mẫu" };
  return { title: `${t.name} · ${t.category.name}`, description: t.description ?? undefined, openGraph: { title: t.name, description: t.description ?? undefined, url: `${SITE.url}/mau/${slug}` } };
}

export default function TemplatePage({ params }: PageProps<"/mau/[slug]">) {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-28 md:px-10">
      <Suspense fallback={<div className="grid gap-12 lg:grid-cols-[1.1fr_1fr]"><div className="aspect-square animate-pulse rounded bg-ink/5" /><div className="h-96 animate-pulse rounded bg-ink/5" /></div>}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}

const PRINT_KIND_LABEL: Record<PrintOption["kind"], string> = { PAPER: "Giấy", THICKNESS: "Độ dày", SIZE: "Kích thước", PRINT_METHOD: "Kỹ thuật in", ENVELOPE: "Phong bì", FINISHING: "Hoàn thiện" };

async function Detail({ params }: { params: PageProps<"/mau/[slug]">["params"] }) {
  const { slug } = await params;
  const t = await getTemplate(slug);
  if (!t) notFound();
  const digital = t.products.find((p) => p.type === "DIGITAL");
  const physical = t.products.find((p) => p.type === "PHYSICAL");
  const formats = [t.formats.print && "Thiệp in", t.formats.digital && "Thiệp online", t.formats.story && "Kể chuyện điện ảnh", t.formats.threeD && "Phong bì 3D"].filter(Boolean) as string[];

  return (
    <>
      <nav aria-label="Đường dẫn" className="mb-8 text-sm text-muted">
        <Link href="/thiep" className="link-underline">Bộ sưu tập</Link> <span aria-hidden>/</span>{" "}
        <Link href={`/thiep?category=${t.category.slug}`} className="link-underline">{t.category.name}</Link>
      </nav>
      <div className="grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <div className="lg:sticky lg:top-24 lg:h-fit">
          <TemplateShowcase design={t.design} experience={t.experience} name={t.name} />
        </div>
        <div>
          <p className="eyebrow">{t.category.name} · {t.code}</p>
          <h1 className="mt-4 font-display text-5xl leading-[1.02] md:text-6xl">{t.name}</h1>
          {t.isExclusive ? <p className="mt-4 inline-block rounded-full bg-oxblood/10 px-3 py-1 text-xs text-oxblood">Thiết kế độc quyền</p> : null}
          <p className="mt-6 text-lg text-ink-soft">{t.description}</p>
          {t.artDirection ? <p className="mt-4 border-l-2 border-gold pl-4 font-serif text-lg italic text-ink-soft">{t.artDirection}</p> : null}

          <ul className="mt-8 flex flex-wrap gap-2 text-sm">
            {formats.map((f) => <li key={f} className="rounded-full border border-line px-3 py-1">{f}</li>)}
            {t.styleTags.map((s) => <li key={s}><Link href={`/thiep?style=${s}`} className="block rounded-full bg-ink/5 px-3 py-1 hover:bg-ink/10">{STYLE_LABEL[s] ?? s}</Link></li>)}
          </ul>

          <div className="mt-10 grid gap-3 sm:grid-cols-2">
            {digital ? (
              <div className="rounded-[2px] border border-line bg-card p-5">
                <p className="eyebrow">Thiệp online</p>
                <p className="mt-3 font-display text-3xl">{formatVnd(digital.basePrice)}</p>
                <p className="mt-2 text-sm text-muted">Link riêng cho từng khách, xác nhận tham dự, thống kê{t.formats.story ? ", trang kể chuyện" : ""}{t.formats.threeD ? ", phong bì 3D" : ""}.</p>
              </div>
            ) : null}
            {physical ? (
              <div className="rounded-[2px] border border-line bg-card p-5">
                <p className="eyebrow">Thiệp in</p>
                <p className="mt-3 font-display text-3xl">{formatVnd(physical.basePrice)}<span className="text-base text-muted"> /thiệp</span></p>
                <p className="mt-2 text-sm text-muted">Tối thiểu {physical.minQuantity} thiệp. Giá giảm theo số lượng.</p>
              </div>
            ) : null}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <StartDesignButton templateId={t.id} slug={t.slug} />
            <FavoriteButton templateId={t.id} initial={t.isFavorite} withLabel />
          </div>
          {t.story ? (
            <Link href={`/mau/${t.slug}/demo`} className="group mt-4 flex items-center gap-4 rounded-[2px] border border-line bg-card p-4 transition hover:border-ink">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-paper" aria-hidden>▶</span>
              <span className="flex-1">
                <span className="block font-medium">Xem thử thiệp online 3D</span>
                <span className="text-sm text-muted">Mở phong bì, cuộn qua câu chuyện và không gian 3D như khách mời sẽ thấy</span>
              </span>
              <span className="text-muted transition group-hover:translate-x-1" aria-hidden>→</span>
            </Link>
          ) : null}
          <p className="mt-3 text-sm text-muted">Miễn phí cá nhân hoá và lưu bản nháp. Chỉ thanh toán khi in hoặc gửi.</p>

          {physical ? <PrintDetails product={physical} /> : null}
          <Includes t={t} />
        </div>
      </div>

      {t.related.length ? (
        <section className="mt-28" aria-labelledby="related">
          <div className="flex items-end justify-between gap-6">
            <h2 id="related" className="text-title">Cùng danh mục</h2>
            <Link href={`/thiep?category=${t.category.slug}`} className="link-underline text-sm">Xem tất cả</Link>
          </div>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {t.related.slice(0, 4).map((r) => <li key={r.id}><TemplateCardView t={r} /></li>)}
          </ul>
        </section>
      ) : null}
    </>
  );
}

function PrintDetails({ product }: { product: TemplateDetail["products"][number] }) {
  const byKind = new Map<PrintOption["kind"], PrintOption[]>();
  for (const o of product.printOptions) byKind.set(o.kind, [...(byKind.get(o.kind) ?? []), o]);
  return (
    <details className="group mt-12 border-t border-line pt-6" open>
      <summary className="flex cursor-pointer list-none items-center justify-between font-display text-2xl">
        Bảng giá & chất liệu in <span className="text-base transition group-open:rotate-45" aria-hidden>+</span>
      </summary>
      <table className="mt-6 w-full text-sm">
        <caption className="sr-only">Giá theo số lượng</caption>
        <thead><tr className="text-left text-muted"><th className="py-2 font-normal">Số lượng</th><th className="py-2 text-right font-normal">Đơn giá</th></tr></thead>
        <tbody>
          {product.priceTiers.map((tier) => (
            <tr key={tier.minQuantity} className="border-t border-line"><td className="py-2">Từ {tier.minQuantity} thiệp</td><td className="py-2 text-right">{formatVnd(tier.unitPrice)}</td></tr>
          ))}
        </tbody>
      </table>
      <dl className="mt-8 grid gap-6 sm:grid-cols-2">
        {[...byKind].map(([kind, opts]) => (
          <div key={kind}>
            <dt className="eyebrow">{PRINT_KIND_LABEL[kind]}</dt>
            <dd className="mt-2 space-y-1 text-sm">
              {opts.map((o) => (
                <p key={o.id} className="flex justify-between gap-3">
                  <span>{o.name}{o.isDefault ? <span className="ml-1 text-muted">(mặc định)</span> : null}</span>
                  <span className="text-muted">{o.unitSurcharge ? `+${formatVnd(o.unitSurcharge)}` : "—"}</span>
                </p>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-xs text-muted">Phụ phí tính trên mỗi thiệp; một số kỹ thuật (ép kim, dập nổi, offset) có phí khuôn một lần. Thời gian sản xuất 3–7 ngày làm việc tuỳ lựa chọn.</p>
    </details>
  );
}

function Includes({ t }: { t: TemplateDetail }) {
  const fields = t.design.fields.filter((f) => !f.personalization);
  return (
    <details className="group mt-6 border-t border-line pt-6">
      <summary className="flex cursor-pointer list-none items-center justify-between font-display text-2xl">
        Bạn sẽ tuỳ chỉnh được gì <span className="text-base transition group-open:rotate-45" aria-hidden>+</span>
      </summary>
      <ul className="mt-5 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {fields.map((f) => <li key={f.key} className="flex gap-2"><span className="text-gold">—</span>{f.label}</li>)}
        {t.design.tokens.palettes.length ? <li className="flex gap-2"><span className="text-gold">—</span>{t.design.tokens.palettes.length + 1} bảng màu được tuyển chọn</li> : null}
        <li className="flex gap-2"><span className="text-gold">—</span>Lời mời cá nhân theo tên từng khách</li>
      </ul>
      <p className="mt-4 text-xs text-muted">Bố cục, hoạ tiết và kiểu chữ được khoá để giữ trọn tinh thần thiết kế.</p>
    </details>
  );
}
