import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { apiAsUserOrNull } from "@/lib/api/server";
import { requireUser } from "@/lib/session";
import type { EditorDesign } from "@/lib/editor/model";
import { Editor } from "@/components/editor/Editor";

export const metadata: Metadata = { title: "Trình thiết kế" };

export default function EditorPage({ params }: PageProps<"/thiet-ke/[id]">) {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <Load params={params} />
    </Suspense>
  );
}

async function Load({ params }: { params: PageProps<"/thiet-ke/[id]">["params"] }) {
  const { id } = await params;
  await requireUser(`/thiet-ke/${id}`);
  const design = await apiAsUserOrNull<EditorDesign>(`/designs/${id}`);
  if (!design) notFound();
  return <Editor design={design} />;
}

function EditorSkeleton() {
  return (
    <div className="grid h-dvh place-items-center bg-paper-deep">
      <p className="font-serif text-xl italic text-muted">Đang mở trình thiết kế…</p>
    </div>
  );
}
