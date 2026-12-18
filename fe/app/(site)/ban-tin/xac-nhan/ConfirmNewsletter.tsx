"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import { ButtonLink } from "@/components/ui/Button";

export function ConfirmNewsletter() {
  const token = useSearchParams().get("token");
  const [state, setState] = useState<{ ok: boolean; message: string } | null>(null);
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    if (!token) {
      setState({ ok: false, message: "Liên kết xác nhận không đầy đủ." });
      return;
    }
    api("/newsletter/confirm", { method: "POST", json: { token } })
      .then(() => setState({ ok: true, message: "Bạn đã đăng ký thành công. Hẹn gặp bạn trong lá thư đầu tiên." }))
      .catch((e) => setState({ ok: false, message: errorMessage(e) }));
  }, [token]);

  if (!state) return <p className="mt-6 font-serif text-2xl italic text-muted">Đang xác nhận…</p>;
  return (
    <>
      <h1 className="mt-6 text-title">{state.ok ? "Cảm ơn bạn" : "Chưa thể xác nhận"}</h1>
      <p className="mt-6 text-ink-soft" role="status">{state.message}</p>
      <ButtonLink href="/thiep" className="mx-auto mt-10" arrow>Khám phá bộ sưu tập</ButtonLink>
    </>
  );
}
