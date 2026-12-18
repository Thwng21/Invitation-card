"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { buttonClass, Arrow } from "@/components/ui/Button";

/** Creates the visitor's own copy of the template and opens it in the editor. */
export function StartDesignButton({ templateId, slug, label = "Cá nhân hoá mẫu này", variant = "primary" }: { templateId: string; slug: string; label?: string; variant?: "primary" | "secondary" }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        disabled={pending}
        className={buttonClass(variant, "lg", "w-full sm:w-auto")}
        onClick={async () => {
          setPending(true);
          setError(null);
          try {
            const d = await api<{ id: string }>("/designs", { method: "POST", json: { templateId } });
            router.push(`/thiet-ke/${d.id}`);
          } catch (e) {
            setPending(false);
            if (e instanceof ApiError && e.status === 401) router.push(`/dang-nhap?next=${encodeURIComponent(`/mau/${slug}`)}`);
            else setError(errorMessage(e));
          }
        }}
      >
        {pending ? "Đang mở trình thiết kế…" : label}
        <Arrow />
      </button>
      {error ? <p role="alert" className="mt-2 text-sm text-oxblood">{error}</p> : null}
    </div>
  );
}
