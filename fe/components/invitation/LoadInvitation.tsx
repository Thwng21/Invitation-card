import { notFound } from "next/navigation";
import { ApiError } from "@/lib/api/errors";
import { apiPublic } from "@/lib/api/server";
import { Experience } from "./Experience";
import { PasscodeGate } from "./PasscodeGate";
import type { InvitationData } from "./types";

/** Server loader shared by the generic and the personal invitation URL. */
export async function LoadInvitation({ slug, guest, passcode }: { slug: string; guest?: string; passcode?: string }) {
  const q = new URLSearchParams();
  if (guest) q.set("guest", guest);
  if (passcode) q.set("passcode", passcode);
  try {
    const data = await apiPublic<InvitationData>(`/public/invitations/${slug}${q.size ? `?${q}` : ""}`, { cache: "no-store" });
    return <Experience data={data} mode={{ kind: "live", slug, guestToken: guest, passcode }} />;
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.status === 404) notFound();
      if (e.status === 401) return <PasscodeGate wrong={Boolean(passcode)} />;
      return <Notice title={e.status === 410 ? "Thiệp mời đã được gỡ" : "Không mở được thiệp mời"} body={e.message} />;
    }
    throw e;
  }
}

export function Notice({ title, body }: { title: string; body: string }) {
  return (
    <div className="grid min-h-[100svh] place-items-center bg-paper px-6 text-center">
      <div className="max-w-sm">
        <p className="font-display text-3xl">{title}</p>
        <p className="mt-3 text-ink-soft">{body}</p>
      </div>
    </div>
  );
}
