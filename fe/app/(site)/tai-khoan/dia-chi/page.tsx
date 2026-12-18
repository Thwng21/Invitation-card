import { Suspense } from "react";
import { apiAsUserOrNull } from "@/lib/api/server";
import { AddressBook, type Address } from "@/components/account/AddressBook";

export default function AddressesPage() {
  return (
    <div>
      <p className="eyebrow">Giao hàng</p>
      <h1 className="mt-3 text-title">Sổ địa chỉ</h1>
      <p className="mt-3 max-w-lg text-ink-soft">Địa chỉ nhận thiệp in. Địa chỉ mặc định sẽ được chọn sẵn khi thanh toán.</p>
      <Suspense fallback={<div className="mt-10 h-40 animate-pulse rounded bg-ink/5" />}>
        <List />
      </Suspense>
    </div>
  );
}

async function List() {
  const addresses = (await apiAsUserOrNull<Address[]>("/me/addresses")) ?? [];
  return <AddressBook initial={addresses} />;
}
