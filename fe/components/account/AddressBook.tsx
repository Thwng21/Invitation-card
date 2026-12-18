"use client";

import { useState } from "react";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import { Button } from "@/components/ui/Button";
import { Field, FormError } from "@/components/ui/Field";

export type Address = {
  id: string;
  label: string | null;
  recipient: string;
  phone: string;
  line1: string;
  line2: string | null;
  ward: string | null;
  district: string | null;
  province: string;
  postalCode: string | null;
  isDefault: boolean;
};

const EMPTY = { label: "", recipient: "", phone: "", line1: "", ward: "", district: "", province: "", isDefault: false };

export function formatAddress(a: Pick<Address, "line1" | "line2" | "ward" | "district" | "province">) {
  return [a.line1, a.line2, a.ward, a.district, a.province].filter(Boolean).join(", ");
}

/** Address CRUD. Also used at checkout with `onSelect`. */
export function AddressBook({ initial, onSelect, selectedId }: { initial: Address[]; onSelect?: (a: Address) => void; selectedId?: string }) {
  const [items, setItems] = useState(initial);
  const [editing, setEditing] = useState<string | "new" | null>(initial.length === 0 ? "new" : null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const reload = async () => setItems(await api<Address[]>("/me/addresses"));
  const startEdit = (a?: Address) => {
    setError(null);
    setEditing(a?.id ?? "new");
    setForm(a ? { label: a.label ?? "", recipient: a.recipient, phone: a.phone, line1: a.line1, ward: a.ward ?? "", district: a.district ?? "", province: a.province, isDefault: a.isDefault } : EMPTY);
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError(null);
    const body = Object.fromEntries(Object.entries(form).filter(([, v]) => v !== ""));
    try {
      const saved = editing === "new" ? await api<Address>("/me/addresses", { method: "POST", json: body }) : await api<Address>(`/me/addresses/${editing}`, { method: "PATCH", json: body });
      await reload();
      setEditing(null);
      onSelect?.(saved);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  };
  const remove = async (id: string) => {
    if (!confirm("Xoá địa chỉ này?")) return;
    await api(`/me/addresses/${id}`, { method: "DELETE" }).catch((e) => setError(errorMessage(e)));
    await reload();
  };
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  return (
    <div className="mt-8 space-y-4">
      <ul className="grid gap-3 md:grid-cols-2">
        {items.map((a) => (
          <li key={a.id} className={`rounded-[2px] border p-5 transition ${selectedId === a.id ? "border-ink bg-card" : "border-line bg-card"}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="text-sm">
                <p className="font-medium">{a.recipient} · {a.phone}{a.label ? <span className="ml-2 text-muted">({a.label})</span> : null}</p>
                <p className="mt-1 text-ink-soft">{formatAddress(a)}</p>
                {a.isDefault ? <p className="eyebrow mt-3 !text-oxblood">Mặc định</p> : null}
              </div>
              <div className="flex shrink-0 gap-3 text-sm">
                {onSelect ? <button type="button" className="link-underline" onClick={() => onSelect(a)}>{selectedId === a.id ? "Đã chọn" : "Chọn"}</button> : null}
                <button type="button" className="text-muted link-underline" onClick={() => startEdit(a)}>Sửa</button>
                <button type="button" className="text-muted link-underline" onClick={() => remove(a.id)}>Xoá</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {editing ? (
        <form onSubmit={save} className="grid gap-4 rounded-[2px] border border-line bg-card p-6 md:grid-cols-2">
          <div className="md:col-span-2"><FormError message={error} /></div>
          <Field label="Người nhận" value={form.recipient} onChange={set("recipient")} required autoComplete="name" />
          <Field label="Số điện thoại" value={form.phone} onChange={set("phone")} required type="tel" autoComplete="tel" />
          <Field className="md:col-span-2" label="Địa chỉ (số nhà, đường)" value={form.line1} onChange={set("line1")} required autoComplete="address-line1" />
          <Field label="Phường / Xã" value={form.ward} onChange={set("ward")} />
          <Field label="Quận / Huyện" value={form.district} onChange={set("district")} />
          <Field label="Tỉnh / Thành phố" value={form.province} onChange={set("province")} required autoComplete="address-level1" />
          <Field label="Nhãn (Nhà, Công ty…)" value={form.label} onChange={set("label")} />
          <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" checked={form.isDefault} onChange={set("isDefault")} className="accent-[var(--color-oxblood)]" /> Đặt làm địa chỉ mặc định</label>
          <div className="flex gap-3 md:col-span-2">
            <Button type="submit" disabled={pending}>{pending ? "Đang lưu…" : "Lưu địa chỉ"}</Button>
            {items.length ? <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Huỷ</Button> : null}
          </div>
        </form>
      ) : (
        <Button variant="secondary" onClick={() => startEdit()}>+ Thêm địa chỉ</Button>
      )}
    </div>
  );
}
