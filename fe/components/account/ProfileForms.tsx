"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import type { SessionUser } from "@/lib/api/types";
import { Button } from "@/components/ui/Button";
import { Field, FormError, FormNotice } from "@/components/ui/Field";

export function ProfileForm({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [state, setState] = useState<{ ok?: string; err?: string; pending?: boolean }>({});
  return (
    <form
      className="mt-6 space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setState({ pending: true });
        try {
          await api("/me", { method: "PATCH", json: { fullName, phone: phone || null } });
          setState({ ok: "Đã lưu thay đổi." });
          router.refresh();
        } catch (err) {
          setState({ err: errorMessage(err) });
        }
      }}
    >
      {state.ok ? <FormNotice>{state.ok}</FormNotice> : null}
      <FormError message={state.err ?? null} />
      <Field label="Email" value={user.email} disabled readOnly hint={user.emailVerified ? "Đã xác minh" : "Chưa xác minh"} />
      <Field label="Họ và tên" value={fullName} onChange={(e) => setFullName(e.target.value)} required autoComplete="name" />
      <Field label="Số điện thoại" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" autoComplete="tel" />
      <Button type="submit" disabled={state.pending}>{state.pending ? "Đang lưu…" : "Lưu thay đổi"}</Button>
    </form>
  );
}

export function PasswordForm() {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [state, setState] = useState<{ ok?: string; err?: string; pending?: boolean }>({});
  return (
    <form
      className="mt-6 space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setState({ pending: true });
        try {
          await api("/me/password", { method: "POST", json: { currentPassword: cur, newPassword: next } });
          setCur("");
          setNext("");
          setState({ ok: "Đã đổi mật khẩu. Các thiết bị khác đã được đăng xuất." });
        } catch (err) {
          setState({ err: errorMessage(err) });
        }
      }}
    >
      {state.ok ? <FormNotice>{state.ok}</FormNotice> : null}
      <FormError message={state.err ?? null} />
      <Field label="Mật khẩu hiện tại" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} required />
      <Field label="Mật khẩu mới" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} hint="Ít nhất 8 ký tự, có cả chữ và số." />
      <Button type="submit" disabled={state.pending || !cur || next.length < 8}>{state.pending ? "Đang lưu…" : "Đổi mật khẩu"}</Button>
    </form>
  );
}

export function SessionsPanel({ sessions }: { sessions: { id: string; userAgent: string | null; ipAddress: string | null; createdAt: string }[] }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <div className="mt-6">
      <ul className="divide-y divide-line">
        {sessions.map((s) => (
          <li key={s.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
            <span>{describeAgent(s.userAgent)}</span>
            <span className="text-muted">Đăng nhập {new Date(s.createdAt).toLocaleString("vi-VN")}</span>
          </li>
        ))}
      </ul>
      <Button
        variant="secondary"
        className="mt-6"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          await api("/auth/logout-all", { method: "POST" }).catch(() => undefined);
          router.replace("/dang-nhap");
          router.refresh();
        }}
      >
        Đăng xuất khỏi mọi thiết bị
      </Button>
    </div>
  );
}

function describeAgent(ua: string | null): string {
  if (!ua) return "Thiết bị không xác định";
  const os = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "Thiết bị";
  const br = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : /Zalo/.test(ua) ? "Zalo" : "Trình duyệt";
  return `${br} trên ${os}`;
}
