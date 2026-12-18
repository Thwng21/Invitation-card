"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import type { PaymentNext, PaymentProviderInfo } from "@/lib/api/commerce-types";

/** Pay again / switch method / cancel, for a pending order. */
export function OrderActions({ code, providers }: { code: string; providers: PaymentProviderInfo[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const enabled = providers.filter((p) => p.enabled);

  const pay = async (provider: PaymentProviderInfo["id"]) => {
    setBusy(true);
    setError(null);
    try {
      const next = await api<PaymentNext>(`/orders/${code}/pay`, { method: "POST", json: { provider } });
      if (next.kind === "redirect") window.location.assign(next.url);
      else router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    if (!confirm("Huỷ đơn hàng này?")) return;
    setBusy(true);
    try {
      await api(`/orders/${code}/cancel`, { method: "POST" });
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-6 flex flex-wrap items-center gap-2">
      {enabled.map((p) => (
        <button key={p.id} type="button" disabled={busy} onClick={() => pay(p.id)} className="rounded-full border border-ink px-4 py-2 text-sm hover:bg-ink hover:text-paper disabled:opacity-50">
          {p.id === "BANK_TRANSFER" ? "Thanh toán bằng chuyển khoản" : `Thanh toán qua ${p.name}`}
        </button>
      ))}
      <button type="button" disabled={busy} onClick={cancel} className="px-3 py-2 text-sm text-muted underline hover:text-oxblood">Huỷ đơn</button>
      {error ? <p role="alert" className="w-full text-sm text-oxblood">{error}</p> : null}
    </div>
  );
}

export function ApproveProof({ code, itemId }: { code: string; itemId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        if (!confirm("Xác nhận bản in đã chính xác? Sau khi duyệt, chúng tôi sẽ bắt đầu in và không thể chỉnh sửa nữa.")) return;
        setBusy(true);
        try {
          await api(`/orders/${code}/items/${itemId}/approve-proof`, { method: "POST" });
          router.refresh();
        } catch (e) {
          alert(errorMessage(e));
        } finally {
          setBusy(false);
        }
      }}
      className="rounded-full bg-ink px-4 py-1.5 text-xs text-paper hover:bg-oxblood disabled:opacity-50"
    >
      Duyệt bản in
    </button>
  );
}
