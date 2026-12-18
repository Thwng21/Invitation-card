import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoadInvitation } from "@/components/invitation/LoadInvitation";

/** Personal link: /i/{invitation}/{ten-khach}-{ma}. */
export default function GuestInvitationPage({ params }: PageProps<"/i/[slug]/[guest]">) {
  return (
    <Suspense fallback={<div className="grid min-h-[100svh] place-items-center bg-paper font-serif text-xl italic text-muted">Đang mở thiệp…</div>}>
      <Load params={params} />
    </Suspense>
  );
}

async function Load({ params }: Pick<PageProps<"/i/[slug]/[guest]">, "params">) {
  const { slug, guest } = await params;
  if (!/^[a-z0-9-]{10,100}$/.test(guest)) notFound();
  return <LoadInvitation slug={slug} guest={guest} />;
}
