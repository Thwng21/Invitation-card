import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { apiAsUserOrNull } from "@/lib/api/server";
import { getTemplate } from "@/lib/api/public-data";
import { requireUser } from "@/lib/session";
import type { EditorDesign } from "@/lib/editor/model";
import { DesignCanvas } from "@/components/design/DesignCanvas";
import { FinishOptions } from "@/components/commerce/FinishOptions";

export const metadata: Metadata = { title: "Hoàn tất thiết kế", robots: { index: false } };

export default function FinishPage({ params }: PageProps<"/thiet-ke/[id]/hoan-tat">) {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-32 md:px-10">
      <Suspense fallback={<p className="py-24 text-center font-serif text-xl italic text-muted">Đang tải…</p>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/thiet-ke/[id]/hoan-tat">["params"] }) {
  const { id } = await params;
  await requireUser(`/thiet-ke/${id}/hoan-tat`);
  const design = await apiAsUserOrNull<EditorDesign>(`/designs/${id}`);
  if (!design) notFound();
  const template = await getTemplate(design.template.slug);
  const digital = template?.products.find((p) => p.type === "DIGITAL") ?? null;
  const physical = template?.products.find((p) => p.type === "PHYSICAL") ?? null;
  const missing = design.document.fields.filter((f) => f.required && !f.personalization && !(f.defaultValue ?? "").trim());
  const doc = design.document;

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div>
        <Link href={`/thiet-ke/${id}`} className="text-sm text-muted link-underline">← Quay lại chỉnh sửa</Link>
        <h1 className="mt-4 font-display text-4xl md:text-5xl">{design.title}</h1>
        <p className="mt-2 text-ink-soft">Mẫu {design.template.name} · {doc.canvas.width} × {doc.canvas.height} mm</p>
        <div className="mt-8 space-y-6">
          {doc.pages.map((p, i) => (
            <figure key={p.id}>
              <DesignCanvas doc={doc} pageIndex={i} assets={design.assets} className="shadow-[0_30px_60px_-30px_rgb(29_26_22/0.45)]" />
              <figcaption className="mt-2 text-center text-xs text-muted">{p.name}</figcaption>
            </figure>
          ))}
        </div>
      </div>

      <div className="lg:pt-16">
        <p className="eyebrow">Bước cuối</p>
        <h2 className="mt-3 font-display text-3xl">Bạn muốn gửi thiệp thế nào?</h2>
        <p className="mt-2 text-ink-soft">Có thể chọn cả hai: gửi online cho khách ở xa và in thiệp trao tay cho người thân.</p>

        {missing.length ? (
          <div role="alert" className="mt-6 rounded-[2px] border border-oxblood/30 bg-oxblood/5 p-4 text-sm">
            <p className="font-medium text-oxblood">Thiệp còn thiếu thông tin bắt buộc</p>
            <p className="mt-1 text-ink-soft">{missing.map((f) => f.label).join(", ")}. <Link href={`/thiet-ke/${id}`} className="underline">Bổ sung ngay</Link></p>
          </div>
        ) : null}

        <div className="mt-8">
          {digital || physical ? (
            <FinishOptions designId={id} digital={digital} physical={physical} licensed={Boolean(design.license)} invitationHref={`/su-kien/moi?design=${id}`} />
          ) : (
            <p className="text-muted">Mẫu này hiện tạm ngừng bán.</p>
          )}
        </div>

        <div className="mt-10 border-t border-line pt-6 text-sm text-ink-soft">
          <p>Bạn cũng có thể tải bản PDF in ấn (300 DPI, tràn lề, dấu cắt) ngay trong trình thiết kế, mục <span className="text-ink">Tải về</span>, để in tại nhà in quen thuộc.</p>
        </div>
      </div>
    </div>
  );
}
