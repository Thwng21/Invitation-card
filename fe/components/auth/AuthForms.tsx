"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { Button } from "@/components/ui/Button";
import { Field, FormError, FormNotice } from "@/components/ui/Field";
import { safeNext } from "./AuthShell";

function useSubmit() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const run = async (fn: () => Promise<void>) => {
    setPending(true);
    setError(null);
    setFieldErrors({});
    try {
      await fn();
    } catch (e) {
      if (e instanceof ApiError && e.details.length) {
        // API messages are "field: message" for validation errors.
        const fe: Record<string, string> = {};
        const general: string[] = [];
        for (const d of e.details) {
          const m = /^(\w+): (.*)$/.exec(d);
          if (m) fe[m[1]] = m[2];
          else general.push(d);
        }
        setFieldErrors(fe);
        setError(general[0] ?? (Object.keys(fe).length ? null : errorMessage(e)));
      } else setError(errorMessage(e));
    } finally {
      setPending(false);
    }
  };
  return { pending, error, fieldErrors, run };
}

export function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { pending, error, fieldErrors, run } = useSubmit();

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          await api("/auth/login", { method: "POST", json: { email, password } });
          router.replace(next);
          router.refresh();
        });
      }}
    >
      <FormError message={error} />
      <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={fieldErrors.email} />
      <Field label="Mật khẩu" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} error={fieldErrors.password} />
      <div className="flex justify-end">
        <Link href="/quen-mat-khau" className="text-sm link-underline text-ink-soft">Quên mật khẩu?</Link>
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? "Đang đăng nhập…" : "Đăng nhập"}</Button>
      <p className="text-center text-sm text-ink-soft">
        Chưa có tài khoản? <Link href={`/dang-ky${next !== "/tai-khoan" ? `?next=${encodeURIComponent(next)}` : ""}`} className="text-ink link-underline">Tạo tài khoản</Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [form, setForm] = useState({ fullName: "", email: "", password: "", phone: "" });
  const [accepted, setAccepted] = useState(false);
  const { pending, error, fieldErrors, run } = useSubmit();
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          await api("/auth/register", { method: "POST", json: { ...form, phone: form.phone || undefined } });
          router.replace(next);
          router.refresh();
        });
      }}
    >
      <FormError message={error} />
      <Field label="Họ và tên" autoComplete="name" required value={form.fullName} onChange={set("fullName")} error={fieldErrors.fullName} />
      <Field label="Email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} error={fieldErrors.email} />
      <Field label="Số điện thoại (không bắt buộc)" type="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} error={fieldErrors.phone} />
      <Field label="Mật khẩu" type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={set("password")} error={fieldErrors.password} hint="Ít nhất 8 ký tự, có cả chữ và số." />
      <label className="flex items-start gap-3 text-sm text-ink-soft">
        <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-1 accent-[var(--color-oxblood)]" required />
        <span>Tôi đồng ý với <Link href="/chinh-sach" className="text-ink link-underline">điều khoản và chính sách bảo mật</Link>.</span>
      </label>
      <Button type="submit" size="lg" className="w-full" disabled={pending || !accepted}>{pending ? "Đang tạo tài khoản…" : "Tạo tài khoản"}</Button>
      <p className="text-center text-sm text-ink-soft">
        Đã có tài khoản? <Link href={`/dang-nhap${next !== "/tai-khoan" ? `?next=${encodeURIComponent(next)}` : ""}`} className="text-ink link-underline">Đăng nhập</Link>
      </p>
    </form>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const { pending, error, fieldErrors, run } = useSubmit();
  if (sent) return <FormNotice>Nếu <strong>{email}</strong> có tài khoản, bạn sẽ nhận được email chứa liên kết đặt lại mật khẩu trong vài phút. Liên kết có hiệu lực trong 1 giờ.</FormNotice>;
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); run(async () => { await api("/auth/forgot-password", { method: "POST", json: { email } }); setSent(true); }); }}>
      <FormError message={error} />
      <Field label="Email đã đăng ký" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={fieldErrors.email} />
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? "Đang gửi…" : "Gửi liên kết đặt lại"}</Button>
      <p className="text-center text-sm"><Link href="/dang-nhap" className="link-underline text-ink-soft">Quay lại đăng nhập</Link></p>
    </form>
  );
}

export function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const { pending, error, fieldErrors, run } = useSubmit();
  if (!token) return <FormError message="Liên kết không hợp lệ. Hãy yêu cầu một liên kết đặt lại mới." />;
  if (done) return (
    <div className="space-y-6">
      <FormNotice>Mật khẩu đã được cập nhật. Vì an toàn, mọi thiết bị đã được đăng xuất.</FormNotice>
      <Link href="/dang-nhap" className="link-underline">Đăng nhập với mật khẩu mới</Link>
    </div>
  );
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); run(async () => { await api("/auth/reset-password", { method: "POST", json: { token, password } }); setDone(true); }); }}>
      <FormError message={error} />
      <Field label="Mật khẩu mới" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} error={fieldErrors.password} hint="Ít nhất 8 ký tự, có cả chữ và số." />
      <Field label="Nhập lại mật khẩu" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} error={confirm && confirm !== password ? "Mật khẩu nhập lại không khớp" : null} />
      <Button type="submit" size="lg" className="w-full" disabled={pending || password !== confirm}>{pending ? "Đang lưu…" : "Đặt mật khẩu mới"}</Button>
    </form>
  );
}

export function VerifyEmail() {
  const token = useSearchParams().get("token");
  const [state, setState] = useState<{ ok: boolean; message: string } | null>(null);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    if (!token) return setState({ ok: false, message: "Liên kết xác minh không đầy đủ." });
    api("/auth/verify-email", { method: "POST", json: { token } })
      .then(() => setState({ ok: true, message: "Email của bạn đã được xác minh." }))
      .catch((e) => setState({ ok: false, message: errorMessage(e) }));
  }, [token]);
  if (!state) return <p className="font-serif text-xl italic text-muted">Đang xác minh…</p>;
  return (
    <div className="space-y-6">
      {state.ok ? <FormNotice>{state.message}</FormNotice> : <FormError message={state.message} />}
      <Link href="/tai-khoan" className="link-underline">Đến trang tài khoản</Link>
    </div>
  );
}
