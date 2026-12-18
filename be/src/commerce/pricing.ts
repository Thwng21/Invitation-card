/**
 * Pricing rules, kept pure so the cart, checkout and admin previews compute
 * the same numbers, and so they are easy to test. All amounts are integer VND.
 */

export type PrintOptionRow = {
  id: string;
  kind: 'PAPER' | 'THICKNESS' | 'SIZE' | 'PRINT_METHOD' | 'ENVELOPE' | 'FINISHING';
  code: string;
  name: string;
  unitSurcharge: number;
  setupFee: number;
  leadTimeDays: number;
  attributes: unknown;
  isDefault: boolean;
};

export type ProductForPricing = {
  type: 'DIGITAL' | 'PHYSICAL' | 'BUNDLE';
  basePrice: number;
  minQuantity: number;
  priceTiers: { minQuantity: number; unitPrice: number }[];
  options: PrintOptionRow[];
};

/** Chosen print options: one code per kind, several finishes. */
export type PrintSelection = Partial<Record<Exclude<PrintOptionRow['kind'], 'FINISHING'>, string>> & { FINISHING?: string[] };

export type PricedLine = {
  quantity: number;
  unitPrice: number;
  setupFees: number;
  lineTotal: number;
  leadTimeDays: number;
  /** Resolved options, snapshotted onto the order item. */
  options: { kind: string; code: string; name: string; unitSurcharge: number; setupFee: number }[];
  baseUnitPrice: number;
};

export class PricingError extends Error {}

const SINGLE_KINDS = ['PAPER', 'THICKNESS', 'SIZE', 'PRINT_METHOD', 'ENVELOPE'] as const;
const BASE_LEAD_DAYS = 3;

export function defaultSelection(options: PrintOptionRow[]): PrintSelection {
  const sel: PrintSelection = {};
  for (const kind of SINGLE_KINDS) {
    const o = options.find((x) => x.kind === kind && x.isDefault) ?? options.find((x) => x.kind === kind);
    if (o) sel[kind] = o.code;
  }
  sel.FINISHING = options.filter((x) => x.kind === 'FINISHING' && x.isDefault).map((x) => x.code);
  return sel;
}

export function tierPrice(p: ProductForPricing, quantity: number): number {
  const tiers = [...p.priceTiers].sort((a, b) => a.minQuantity - b.minQuantity);
  let price = p.basePrice;
  for (const t of tiers) if (quantity >= t.minQuantity) price = t.unitPrice;
  return price;
}

export function priceLine(p: ProductForPricing, quantity: number, selection?: PrintSelection): PricedLine {
  if (!Number.isInteger(quantity) || quantity < 1) throw new PricingError('Số lượng không hợp lệ');

  if (p.type === 'DIGITAL') {
    if (quantity !== 1) throw new PricingError('Thiệp online được mua một lần cho mỗi thiết kế');
    return { quantity: 1, unitPrice: p.basePrice, baseUnitPrice: p.basePrice, setupFees: 0, lineTotal: p.basePrice, leadTimeDays: 0, options: [] };
  }

  if (quantity < p.minQuantity) throw new PricingError(`Số lượng tối thiểu là ${p.minQuantity} thiệp`);
  if (quantity > 5000) throw new PricingError('Đơn trên 5.000 thiệp vui lòng liên hệ để được báo giá riêng');

  const sel = { ...defaultSelection(p.options), ...(selection ?? {}) };
  const byCode = new Map(p.options.map((o) => [o.code, o]));
  const chosen: PrintOptionRow[] = [];
  for (const kind of SINGLE_KINDS) {
    const code = sel[kind];
    if (!code) continue;
    const o = byCode.get(code);
    if (!o || o.kind !== kind) throw new PricingError(`Lựa chọn "${code}" không áp dụng cho mẫu này`);
    chosen.push(o);
  }
  for (const code of new Set(sel.FINISHING ?? [])) {
    const o = byCode.get(code);
    if (!o || o.kind !== 'FINISHING') throw new PricingError(`Lựa chọn "${code}" không áp dụng cho mẫu này`);
    chosen.push(o);
  }

  const method = chosen.find((o) => o.kind === 'PRINT_METHOD');
  const minQty = Number((method?.attributes as { minQty?: number } | null)?.minQty ?? 0);
  if (minQty && quantity < minQty) throw new PricingError(`${method!.name} cần tối thiểu ${minQty} thiệp`);

  const base = tierPrice(p, quantity);
  const surcharge = chosen.reduce((s, o) => s + o.unitSurcharge, 0);
  const setupFees = chosen.reduce((s, o) => s + o.setupFee, 0);
  const unitPrice = base + surcharge;
  return {
    quantity,
    baseUnitPrice: base,
    unitPrice,
    setupFees,
    lineTotal: unitPrice * quantity + setupFees,
    leadTimeDays: BASE_LEAD_DAYS + Math.max(0, ...chosen.map((o) => o.leadTimeDays)),
    options: chosen.map((o) => ({ kind: o.kind, code: o.code, name: o.name, unitSurcharge: o.unitSurcharge, setupFee: o.setupFee })),
  };
}

export const SHIPPING = { flat: 35_000, freeFrom: 2_000_000 };

export function shippingFee(physicalSubtotal: number, hasPhysical: boolean): number {
  if (!hasPhysical) return 0;
  return physicalSubtotal >= SHIPPING.freeFrom ? 0 : SHIPPING.flat;
}

export type CouponRule = {
  discountType: 'PERCENT' | 'FIXED_AMOUNT' | 'FREE_SHIPPING';
  value: number;
  maxDiscount: number | null;
  minOrderTotal: number;
};

/** Discount on the items; FREE_SHIPPING coupons are applied to the shipping fee instead. */
export function couponDiscount(c: CouponRule, subtotal: number): number {
  if (subtotal < c.minOrderTotal || c.discountType === 'FREE_SHIPPING') return 0;
  const raw = c.discountType === 'PERCENT' ? Math.floor((subtotal * Math.min(100, c.value)) / 100) : c.value;
  return Math.max(0, Math.min(subtotal, c.maxDiscount != null ? Math.min(raw, c.maxDiscount) : raw));
}
