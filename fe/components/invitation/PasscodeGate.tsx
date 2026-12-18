"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

/** Asks for the invitation passcode, then reloads with it in the query. */
export function PasscodeGate({ wrong }: { wrong: boolean }) {
  const router = useRouter();
  const path = usePathname();
  const [code, setCode] = useState("");
  return (
    <div className="grid min-h-[100svh] place-items-center bg-paper px-6">
      <form
        className="w-full max-w-xs text-center"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.trim()) router.replace(`${path}?ma=${encodeURIComponent(code.trim())}`);
        }}
      >
        <p className="font-display text-3xl">Thiệp mời riêng tư</p>
        <p className="mt-2 text-sm text-ink-soft">Nhập mật khẩu gia chủ đã gửi cho bạn.</p>
        <label htmlFor="pc" className="sr-only">Mật khẩu</label>
        <input id="pc" type="password" value={code} onChange={(e) => setCode(e.target.value)} autoFocus className="field mt-6 w-full text-center" aria-invalid={wrong || undefined} />
        {wrong ? <p role="alert" className="mt-2 text-sm text-oxblood">Mật khẩu không đúng</p> : null}
        <button type="submit" className="mt-4 w-full rounded-full bg-ink py-3 text-sm text-paper">Mở thiệp</button>
      </form>
    </div>
  );
}
