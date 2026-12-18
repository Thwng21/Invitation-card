import type { DesignDocument } from "@/lib/domain/design-document.schema";
import type { PrintSelection, Quote } from "@/components/commerce/PrintConfigurator";

export type CartLine = {
  id: string;
  quantity: number;
  product: { id: string; type: "DIGITAL" | "PHYSICAL" | "BUNDLE"; name: string; minQuantity: number; template: { id: string; slug: string; name: string; category: { name: string } } };
  design: { id: string; title: string; preview: DesignDocument | null } | null;
  options: PrintSelection | null;
  availableOptions: { id: string; kind: string; code: string; name: string; unitSurcharge: number; setupFee: number; leadTimeDays: number; isDefault: boolean }[];
  line: Quote | null;
  problem: string | null;
};

export type CartView = {
  items: CartLine[];
  totals: { subtotal: number; discount: number; shipping: number; grandTotal: number };
  coupon: { code: string; description: string | null; problem: string | null } | null;
  hasPhysical: boolean;
  canCheckout: boolean;
};

export type PaymentProviderInfo = { id: "VNPAY" | "MOMO" | "BANK_TRANSFER"; name: string; description: string; enabled: boolean };

export type BankInstructions = { bankName: string; accountNo: string; accountName: string; amount: number; note: string; qrUrl: string | null };

export type PaymentNext = { kind: "redirect"; url: string } | { kind: "paid" } | ({ kind: "bank" } & BankInstructions);

export type OrderStatus = "PENDING_PAYMENT" | "PAID" | "IN_PRODUCTION" | "SHIPPED" | "COMPLETED" | "CANCELLED" | "REFUNDED";

export type OrderSummary = {
  id: string;
  code: string;
  status: OrderStatus;
  grandTotal: number;
  placedAt: string;
  paidAt: string | null;
  items: { id: string; name: string; productType: string; quantity: number; lineTotal: number; design: { id: string; title: string } | null }[];
};

export type OrderDetail = {
  id: string;
  code: string;
  status: OrderStatus;
  subtotal: number;
  discountTotal: number;
  shippingFee: number;
  grandTotal: number;
  shippingAddress: { recipient: string; phone: string; line1: string; line2?: string | null; ward?: string | null; district?: string | null; province: string } | null;
  customerNote: string | null;
  placedAt: string;
  paidAt: string | null;
  cancelledAt: string | null;
  coupon: { code: string } | null;
  items: {
    id: string;
    name: string;
    productType: "DIGITAL" | "PHYSICAL" | "BUNDLE";
    quantity: number;
    unitPrice: number;
    setupFees: number;
    lineTotal: number;
    configuration: { options?: { kind: string; name: string }[]; leadTimeDays?: number } | null;
    design: { id: string; title: string; preview: DesignDocument | null } | null;
    printJob: { id: string; status: string; proofApprovedAt: string | null; dueAt: string | null } | null;
    license: { id: string; grantedAt: string } | null;
  }[];
  payments: { id: string; provider: string; status: string; amount: number; createdAt: string; completedAt: string | null; failureReason: string | null }[];
  shipments: { id: string; carrier: string; trackingNumber: string | null; status: string; shippedAt: string | null; deliveredAt: string | null }[];
  statusHistory: { id: string; from: string | null; to: OrderStatus; note: string | null; createdAt: string }[];
  bank: BankInstructions | null;
};

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: string }> = {
  PENDING_PAYMENT: { label: "Chờ thanh toán", tone: "bg-gold/15 text-[#7a5a22]" },
  PAID: { label: "Đã thanh toán", tone: "bg-sage/15 text-sage" },
  IN_PRODUCTION: { label: "Đang sản xuất", tone: "bg-ink/10 text-ink" },
  SHIPPED: { label: "Đang giao", tone: "bg-ink/10 text-ink" },
  COMPLETED: { label: "Hoàn tất", tone: "bg-sage/15 text-sage" },
  CANCELLED: { label: "Đã huỷ", tone: "bg-muted/15 text-muted" },
  REFUNDED: { label: "Đã hoàn tiền", tone: "bg-muted/15 text-muted" },
};

export const PRINT_STATUS: Record<string, string> = {
  AWAITING_PROOF: "Chờ bạn duyệt bản in",
  PROOF_APPROVED: "Đã duyệt, chờ in",
  PREFLIGHT_FAILED: "File cần chỉnh sửa",
  QUEUED: "Trong hàng đợi in",
  PRINTING: "Đang in",
  FINISHING: "Đang gia công",
  QUALITY_CHECK: "Kiểm tra chất lượng",
  PACKED: "Đã đóng gói",
  SHIPPED: "Đã giao vận chuyển",
  CANCELLED: "Đã huỷ",
};
