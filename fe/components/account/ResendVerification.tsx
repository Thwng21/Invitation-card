"use client";

import { useState } from "react";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";

export function ResendVerification() {
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  return (
    <div className="flex items-center gap-3">
      {msg ? <span className="text-ink-soft" role="status">{msg}</span> : null}
      <button
        type="button"
        disabled={pending}
        className="rounded-full border border-ink px-4 py-1.5 text-sm hover:bg-ink hover:text-paper disabled:opacity-50"
        onClick={async () => {
          setPending(true);
          try {
            const r = await api<{ status: string }>("/auth/resend-verification", { method: "POST" });
            setMsg(r.status === "already_verified" ? "Email đã được xác minh." : "Đã gửi lại email xác minh.");
          } catch (e) {
            setMsg(errorMessage(e));
          } finally {
            setPending(false);
          }
        }}
      >
        Gửi lại email
      </button>
    </div>
  );
}
