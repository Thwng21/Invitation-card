"use client";

import { useState } from "react";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import type { ExperienceMode, InvitationData } from "./types";

type Status = "ATTENDING" | "DECLINED" | "MAYBE";

/** RSVP + wish in one form; pre-filled when the guest already answered. */
export function RsvpForm({ data, mode, accent, onSaved }: { data: InvitationData; mode: ExperienceMode; accent: string; onSaved?: (r: { status: Status; message?: string; name: string }) => void }) {
  const mine = data.rsvp.mine;
  const [status, setStatus] = useState<Status | null>(mine?.status ?? null);
  const [companions, setCompanions] = useState(mine?.companions ?? 0);
  const [name, setName] = useState("");
  const [message, setMessage] = useState(mine?.message ?? "");
  const [answers, setAnswers] = useState<Record<string, string | number>>(mine?.answers ?? {});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const max = data.rsvp.maxCompanions;
  const anonymous = !data.guest;

  if (!data.rsvp.enabled) return null;
  if (!data.rsvp.open) return <p className="text-center opacity-70">Đã hết thời hạn xác nhận tham dự. Nếu cần thay đổi, vui lòng liên hệ trực tiếp gia chủ.</p>;
  if (anonymous && !data.rsvp.anonymousAllowed && mode.kind === "live") return <p className="text-center opacity-70">Vui lòng mở thiệp bằng đường dẫn riêng được gửi cho bạn để xác nhận tham dự.</p>;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!status) return setError("Vui lòng chọn bạn có tham dự hay không");
    if (anonymous && !name.trim()) return setError("Vui lòng cho biết tên của bạn");
    setBusy(true);
    setError(null);
    try {
      if (mode.kind === "live") {
        await api(`/public/invitations/${mode.slug}/rsvp`, {
          method: "POST",
          json: { guest: mode.guestToken, passcode: mode.passcode, name: anonymous ? name.trim() : undefined, status, companions: status === "ATTENDING" ? companions : 0, message: data.allowGuestMessages ? message : undefined, answers },
        });
      } else {
        await new Promise((r) => setTimeout(r, 500)); // demo / preview: nothing is recorded
      }
      setDone(status);
      onSaved?.({ status, message: message.trim() || undefined, name: data.guest?.salutation ?? name.trim() });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="text-center">
        <p className="text-4xl" aria-hidden>{done === "ATTENDING" ? "♥" : "✉"}</p>
        <p className="mt-3 text-xl">{done === "ATTENDING" ? "Cảm ơn bạn! Hẹn gặp bạn tại buổi lễ." : done === "MAYBE" ? "Cảm ơn bạn đã phản hồi. Mong sớm nhận được tin của bạn." : "Cảm ơn bạn đã báo tin. Hẹn gặp bạn dịp khác!"}</p>
        {mode.kind !== "live" ? <p className="mt-2 text-xs opacity-60">(Bản xem thử: phản hồi không được lưu)</p> : null}
        <button type="button" className="mt-5 text-sm underline opacity-70" onClick={() => setDone(null)}>Thay đổi phản hồi</button>
      </div>
    );
  }

  const opt = (s: Status, label: string) => (
    <button
      type="button"
      onClick={() => setStatus(s)}
      aria-pressed={status === s}
      className="flex-1 rounded-full border px-3 py-2.5 text-sm transition"
      style={status === s ? { background: accent, borderColor: accent, color: "#fff" } : { borderColor: "currentColor", opacity: 0.85 }}
    >
      {label}
    </button>
  );
  const input = "w-full rounded-xl border border-current/20 bg-white/60 px-4 py-3 text-[15px] text-[#1d1a16] outline-none backdrop-blur placeholder:text-[#1d1a16]/40 focus:border-current/60";

  return (
    <form onSubmit={submit} className="space-y-5">
      {anonymous ? (
        <label className="block">
          <span className="mb-1.5 block text-sm opacity-80">Tên của bạn</span>
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="name" />
        </label>
      ) : null}
      <div className="flex gap-2">
        {opt("ATTENDING", "Sẽ tham dự")}
        {opt("MAYBE", "Chưa chắc")}
        {opt("DECLINED", "Không thể đến")}
      </div>
      {status === "ATTENDING" && max > 0 ? (
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm opacity-80">Số người đi cùng</span>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setCompanions((c) => Math.max(0, c - 1))} className="grid size-9 place-items-center rounded-full border border-current/30" aria-label="Bớt">−</button>
            <span className="w-6 text-center text-lg tabular-nums" aria-live="polite">{companions}</span>
            <button type="button" onClick={() => setCompanions((c) => Math.min(max, c + 1))} className="grid size-9 place-items-center rounded-full border border-current/30" aria-label="Thêm">+</button>
          </div>
        </div>
      ) : null}
      {status === "ATTENDING"
        ? data.rsvp.questions.map((q) => (
            <label key={q.id} className="block">
              <span className="mb-1.5 block text-sm opacity-80">{q.label}{q.required ? " *" : ""}</span>
              {q.type === "choice" ? (
                <select className={input} value={String(answers[q.id] ?? "")} onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}>
                  <option value="">Chọn…</option>
                  {q.options?.map((o) => <option key={o}>{o}</option>)}
                </select>
              ) : (
                <input className={input} type={q.type === "number" ? "number" : "text"} value={String(answers[q.id] ?? "")} onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: q.type === "number" ? Number(e.target.value) : e.target.value }))} />
              )}
            </label>
          ))
        : null}
      {data.allowGuestMessages ? (
        <label className="block">
          <span className="mb-1.5 block text-sm opacity-80">Lời chúc gửi gia chủ</span>
          <textarea className={`${input} min-h-28 resize-none`} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000} placeholder="Viết đôi lời chúc mừng…" />
        </label>
      ) : null}
      {error ? <p role="alert" className="text-sm text-[#b3261e]">{error}</p> : null}
      <button type="submit" disabled={busy} className="w-full rounded-full px-6 py-3.5 text-sm font-medium uppercase tracking-[0.18em] shadow-lg transition disabled:opacity-50" style={{ background: accent, color: "#fff" }}>
        {busy ? "Đang gửi…" : mine ? "Cập nhật phản hồi" : "Gửi phản hồi"}
      </button>
      {data.rsvp.deadline ? <p className="text-center text-xs opacity-60">Vui lòng phản hồi trước {new Intl.DateTimeFormat("vi-VN", { dateStyle: "long", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(data.rsvp.deadline))}</p> : null}
    </form>
  );
}
