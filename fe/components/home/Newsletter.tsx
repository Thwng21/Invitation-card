"use client";

import { useState } from "react";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import { Button } from "@/components/ui/Button";

export function Newsletter() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "sending" | "done" | "error"; message?: string }>({ kind: "idle" });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState({ kind: "sending" });
    try {
      await api("/newsletter/subscribe", { method: "POST", json: { email, source: "homepage" } });
      setState({ kind: "done" });
    } catch (err) {
      setState({ kind: "error", message: errorMessage(err) });
    }
  };

  return (
    <section className="border-t border-line" aria-labelledby="newsletter-title">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-24 md:px-10 lg:grid-cols-2 lg:items-end">
        <div>
          <p className="eyebrow">Thư từ xưởng</p>
          <h2 id="newsletter-title" className="mt-5 text-title">Bộ sưu tập mới, gửi tận hộp thư</h2>
          <p className="mt-5 max-w-md text-ink-soft">Mỗi tháng một lá thư: mẫu thiệp vừa hoàn thiện, câu chuyện phía sau thiết kế và ưu đãi riêng. Không quảng cáo dồn dập.</p>
        </div>
        {state.kind === "done" ? (
          <p role="status" className="font-serif text-2xl italic text-ink-soft">
            Cảm ơn bạn. Hãy mở email <span className="not-italic text-ink">{email}</span> và bấm xác nhận để hoàn tất đăng ký.
          </p>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row" noValidate>
            <label htmlFor="newsletter-email" className="sr-only">Địa chỉ email</label>
            <input
              id="newsletter-email"
              type="email"
              required
              autoComplete="email"
              placeholder="ten@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={state.kind === "error"}
              aria-describedby={state.kind === "error" ? "newsletter-error" : undefined}
              className="h-14 flex-1 border-b border-ink/40 bg-transparent px-1 font-serif text-2xl italic placeholder:text-muted/70 focus:border-ink focus:outline-none"
            />
            <Button type="submit" size="lg" disabled={state.kind === "sending" || !email}>
              {state.kind === "sending" ? "Đang gửi…" : "Đăng ký"}
            </Button>
            {state.kind === "error" ? <p id="newsletter-error" role="alert" className="text-sm text-oxblood sm:absolute sm:mt-16">{state.message}</p> : null}
          </form>
        )}
      </div>
    </section>
  );
}
