import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { getTemplate } from "@/lib/api/public-data";
import { Experience } from "@/components/invitation/Experience";
import type { InvitationData } from "@/components/invitation/types";

export async function generateMetadata({ params }: PageProps<"/mau/[slug]/demo">): Promise<Metadata> {
  const { slug } = await params;
  const t = await getTemplate(slug);
  return { title: t ? `Xem thử thiệp online: ${t.name}` : "Xem thử thiệp" };
}

/** Live demo of a template's online invitation, with its sample content. */
export default function DemoPage({ params }: PageProps<"/mau/[slug]/demo">) {
  return (
    <Suspense fallback={<div className="grid min-h-[100svh] place-items-center bg-paper font-serif text-xl italic text-muted">Đang mở thiệp…</div>}>
      <Demo params={params} />
    </Suspense>
  );
}

async function Demo({ params }: Pick<PageProps<"/mau/[slug]/demo">, "params">) {
  const { slug } = await params;
  const t = await getTemplate(slug);
  if (!t) notFound();
  const at = t.design.fields.find((f) => f.key === "event_at")?.defaultValue ?? null;
  const venue = t.design.fields.find((f) => f.key === "venue")?.defaultValue;
  const address = t.design.fields.find((f) => f.key === "address")?.defaultValue;
  const data: InvitationData = {
    slug: t.slug,
    title: t.name,
    status: "PUBLISHED",
    hostName: "Thiệp Mời",
    eventStartsAt: at,
    eventEndsAt: null,
    timezone: "Asia/Ho_Chi_Minh",
    venues: venue || address ? [{ name: venue || address!, address: address || venue! }] : [],
    snapshot: { document: t.design, story: t.story, assets: {} },
    experience: t.experience,
    guest: { name: "Khách mời", salutation: "Quý khách", maxCompanions: 2 },
    rsvp: { enabled: true, open: true, deadline: null, questions: [], maxCompanions: 2, anonymousAllowed: true, mine: null },
    messages: [
      { id: "d1", respondentName: "Lan Anh", message: "Chúc hai bạn trăm năm hạnh phúc, mãi yêu thương nhau như ngày đầu!", updatedAt: "2026-12-01T09:00:00.000Z" },
      { id: "d2", respondentName: "Gia đình chú Tư", message: "Chúc mừng ngày vui, hẹn gặp cả nhà tại buổi lễ.", updatedAt: "2026-12-01T09:00:00.000Z" },
    ],
    allowGuestMessages: true,
  };
  return (
    <>
      <Experience data={data} mode={{ kind: "demo" }} />
      <div className="fixed left-4 top-4 z-50 flex gap-2">
        <Link href={`/mau/${t.slug}`} className="rounded-full bg-black/55 px-4 py-2 text-xs text-white backdrop-blur hover:bg-black/70">← {t.name}</Link>
        <span className="rounded-full bg-white/70 px-3 py-2 text-xs text-ink backdrop-blur">Bản xem thử</span>
      </div>
    </>
  );
}
