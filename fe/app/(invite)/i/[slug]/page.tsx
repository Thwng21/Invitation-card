import { Suspense } from "react";
import { LoadInvitation } from "@/components/invitation/LoadInvitation";

export default function InvitationPage({ params, searchParams }: PageProps<"/i/[slug]">) {
  return (
    <Suspense fallback={<Splash />}>
      <Load params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Load({ params, searchParams }: Pick<PageProps<"/i/[slug]">, "params" | "searchParams">) {
  const { slug } = await params;
  const sp = await searchParams;
  return <LoadInvitation slug={slug} passcode={typeof sp.ma === "string" ? sp.ma : undefined} />;
}

function Splash() {
  return <div className="grid min-h-[100svh] place-items-center bg-paper font-serif text-xl italic text-muted">Đang mở thiệp…</div>;
}
