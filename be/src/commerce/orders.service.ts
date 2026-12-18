import { BadRequestException, ConflictException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { randomBytes } from 'node:crypto';
import { APP_CONFIG, type AppConfig } from '../core/config/env.js';
import { PrismaService } from '../core/prisma/prisma.service.js';
import { NotificationsService } from '../core/notify/notifications.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { CartService, price, productPricingSelect } from './cart.service.js';
import { momoCreateRequest, vietQrUrl, vnpayPaymentUrl } from '../payments/gateways.js';
import { couponDiscount, shippingFee, type PrintSelection } from './pricing.js';

export type Provider = 'VNPAY' | 'MOMO' | 'BANK_TRANSFER';

const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export function orderCode(now = new Date()): string {
  const t = new Date(now.getTime() + 7 * 3600_000);
  const d = `${String(t.getUTCFullYear()).slice(2)}${String(t.getUTCMonth() + 1).padStart(2, '0')}${String(t.getUTCDate()).padStart(2, '0')}`;
  const r = [...randomBytes(5)].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
  return `TM-${d}-${r}`;
}

/** Pending orders older than this are cancelled automatically. */
const PENDING_TTL_HOURS = 48;

export const orderListSelect = {
  id: true,
  code: true,
  status: true,
  grandTotal: true,
  placedAt: true,
  paidAt: true,
  items: { select: { id: true, name: true, productType: true, quantity: true, lineTotal: true, design: { select: { id: true, title: true } } } },
} as const;

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly db: PrismaService,
    private readonly cart: CartService,
    private readonly notifications: NotificationsService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Which payment methods can actually be used right now. */
  providers() {
    const c = this.config;
    return [
      { id: 'VNPAY' as const, name: 'VNPay', description: 'Thẻ ATM, Visa/Master, QR ngân hàng', enabled: Boolean(c.VNPAY_TMN_CODE && c.VNPAY_HASH_SECRET) },
      { id: 'MOMO' as const, name: 'Ví MoMo', description: 'Thanh toán bằng ứng dụng MoMo', enabled: Boolean(c.MOMO_PARTNER_CODE && c.MOMO_ACCESS_KEY && c.MOMO_SECRET_KEY) },
      { id: 'BANK_TRANSFER' as const, name: 'Chuyển khoản ngân hàng', description: 'Quét mã VietQR, xác nhận trong giờ làm việc', enabled: Boolean(c.BANK_ACCOUNT_NO && c.BANK_ACCOUNT_NAME && c.BANK_NAME) },
    ];
  }

  assertProvider(p: Provider) {
    const found = this.providers().find((x) => x.id === p);
    if (!found?.enabled) throw new BadRequestException(`${found?.name ?? p} hiện chưa được kích hoạt. Vui lòng chọn phương thức khác.`);
  }

  /**
   * Turns the cart into an order. Every line is re-priced from the catalogue
   * inside the transaction; the client never sends prices.
   */
  async checkout(userId: string, input: { provider: Provider; addressId?: string; note?: string }, ip?: string) {
    this.assertProvider(input.provider);
    const view = await this.cart.view(userId);
    if (!view.items.length) throw new BadRequestException('Giỏ hàng đang trống');
    if (!view.canCheckout) throw new BadRequestException('Một số sản phẩm trong giỏ cần được điều chỉnh trước khi thanh toán');

    let shippingAddress: Prisma.InputJsonValue | undefined;
    if (view.hasPhysical) {
      if (!input.addressId) throw new BadRequestException('Vui lòng chọn địa chỉ giao hàng');
      const a = await this.db.address.findFirst({ where: { id: input.addressId, userId } });
      if (!a) throw new NotFoundException('Không tìm thấy địa chỉ');
      shippingAddress = { recipient: a.recipient, phone: a.phone, line1: a.line1, line2: a.line2, ward: a.ward, district: a.district, province: a.province, country: a.country };
    }

    const order = await this.db.$transaction(async (tx) => {
      const cart = await tx.cart.findUnique({
        where: { userId },
        select: { id: true, couponCode: true, items: { select: { id: true, quantity: true, configuration: true, designId: true, product: { select: productPricingSelect } } } },
      });
      if (!cart?.items.length) throw new BadRequestException('Giỏ hàng đang trống');

      const lines = cart.items.map((it) => {
        const sel = (it.configuration as { options?: PrintSelection } | null)?.options;
        const line = price(it.product, it.quantity, sel);
        return { it, line };
      });
      const subtotal = lines.reduce((s, l) => s + l.line.lineTotal, 0);
      const physical = lines.filter((l) => l.it.product.type === 'PHYSICAL');
      let shipping = shippingFee(physical.reduce((s, l) => s + l.line.lineTotal, 0), physical.length > 0);
      let discount = 0;
      let couponId: string | undefined;
      if (cart.couponCode) {
        const c = await this.cart.findCoupon(cart.couponCode, userId);
        if (!c.ok) throw new BadRequestException(c.reason);
        discount = couponDiscount(c.coupon, subtotal);
        if (c.coupon.discountType === 'FREE_SHIPPING' && subtotal >= c.coupon.minOrderTotal) shipping = 0;
        couponId = c.coupon.id;
        // Atomic usage check: never exceed the limit under concurrent checkouts.
        const used = await tx.coupon.updateMany({ where: { id: c.coupon.id, ...(c.coupon.usageLimit != null ? { usedCount: { lt: c.coupon.usageLimit } } : {}) }, data: { usedCount: { increment: 1 } } });
        if (!used.count) throw new ConflictException('Mã giảm giá vừa hết lượt sử dụng');
      }
      const grandTotal = Math.max(0, subtotal - discount + shipping);

      const created = await tx.order.create({
        data: {
          code: orderCode(),
          userId,
          subtotal,
          discountTotal: discount,
          shippingFee: shipping,
          grandTotal,
          couponId,
          shippingAddress,
          customerNote: input.note || undefined,
          items: {
            create: lines.map(({ it, line }) => ({
              productId: it.product.id,
              productType: it.product.type,
              designId: it.designId,
              name: `${it.product.template.name} · ${it.product.type === 'DIGITAL' ? 'Thiệp online' : 'Thiệp in'}`,
              quantity: line.quantity,
              unitPrice: line.unitPrice,
              setupFees: line.setupFees,
              lineTotal: line.lineTotal,
              configuration: { options: line.options, baseUnitPrice: line.baseUnitPrice, leadTimeDays: line.leadTimeDays } as Prisma.InputJsonValue,
            })),
          },
          statusHistory: { create: { to: 'PENDING_PAYMENT', note: 'Đơn hàng được tạo' } },
        },
        select: { id: true, code: true, grandTotal: true },
      });
      if (couponId) await tx.couponRedemption.create({ data: { couponId, userId, orderId: created.id, amount: discount } });
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
      return created;
    });

    // A free order (100% coupon) is paid immediately.
    if (order.grandTotal === 0) {
      await this.markPaid({ orderId: order.id, provider: 'MANUAL', note: 'Đơn hàng 0đ' });
      return { code: order.code, next: { kind: 'paid' as const } };
    }
    return { code: order.code, next: await this.startPayment(order.id, input.provider, ip) };
  }

  /** Creates a payment attempt for a pending order and returns what the client should do next. */
  async startPayment(orderId: string, provider: Provider, ip = '127.0.0.1'): Promise<PaymentNext> {
    this.assertProvider(provider);
    const order = await this.db.order.findUnique({ where: { id: orderId }, select: { id: true, code: true, status: true, grandTotal: true } });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
    if (order.status !== 'PENDING_PAYMENT') throw new BadRequestException('Đơn hàng này không còn chờ thanh toán');

    // Close other open attempts: only one live attempt per order.
    await this.db.payment.updateMany({ where: { orderId, status: 'PENDING' }, data: { status: 'CANCELLED', failureReason: 'Đã chọn phương thức khác' } });
    const reference = `${order.code.replace(/-/g, '')}${randomBytes(3).toString('hex').toUpperCase()}`;
    const payment = await this.db.payment.create({ data: { orderId, provider, amount: order.grandTotal, reference }, select: { id: true } });
    const c = this.config;
    const returnUrl = `${c.APP_URL}/thanh-toan/ket-qua`;

    if (provider === 'VNPAY') {
      const url = vnpayPaymentUrl({ baseUrl: c.VNPAY_URL, tmnCode: c.VNPAY_TMN_CODE!, secret: c.VNPAY_HASH_SECRET!, amount: order.grandTotal, reference, orderInfo: `Thanh toan don hang ${order.code}`, returnUrl: `${returnUrl}?provider=vnpay`, ipAddr: ip });
      await this.db.payment.update({ where: { id: payment.id }, data: { checkoutUrl: url } });
      return { kind: 'redirect', url };
    }

    if (provider === 'MOMO') {
      const body = momoCreateRequest({ partnerCode: c.MOMO_PARTNER_CODE!, accessKey: c.MOMO_ACCESS_KEY!, secret: c.MOMO_SECRET_KEY!, amount: order.grandTotal, orderId: reference, requestId: reference, orderInfo: `Thanh toán đơn hàng ${order.code}`, redirectUrl: `${returnUrl}?provider=momo`, ipnUrl: `${c.API_PUBLIC_URL}/payments/momo/ipn` });
      const res = await fetch(c.MOMO_ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) }).catch((e: Error) => {
        throw new BadRequestException(`Không kết nối được MoMo: ${e.message}`);
      });
      const data = (await res.json().catch(() => ({}))) as { resultCode?: number; payUrl?: string; message?: string };
      if (data.resultCode !== 0 || !data.payUrl) {
        await this.db.payment.update({ where: { id: payment.id }, data: { status: 'FAILED', failureReason: data.message ?? 'MoMo từ chối yêu cầu' } });
        throw new BadRequestException(`MoMo: ${data.message ?? 'không tạo được giao dịch'}`);
      }
      await this.db.payment.update({ where: { id: payment.id }, data: { checkoutUrl: data.payUrl } });
      return { kind: 'redirect', url: data.payUrl };
    }

    return { kind: 'bank', ...this.bankInstructions(order.code, order.grandTotal) };
  }

  bankInstructions(code: string, amount: number) {
    const c = this.config;
    const note = code.replace(/-/g, ' ');
    return {
      bankName: c.BANK_NAME!,
      accountNo: c.BANK_ACCOUNT_NO!,
      accountName: c.BANK_ACCOUNT_NAME!,
      amount,
      note,
      qrUrl: c.BANK_BIN ? vietQrUrl({ bin: c.BANK_BIN, accountNo: c.BANK_ACCOUNT_NO!, accountName: c.BANK_ACCOUNT_NAME!, amount, note }) : null,
    };
  }

  /**
   * The only way an order becomes PAID. Idempotent: the payment row moves out
   * of PENDING exactly once, so duplicate IPNs or a double admin click do nothing.
   */
  async markPaid(input: { orderId: string; provider: 'VNPAY' | 'MOMO' | 'BANK_TRANSFER' | 'MANUAL'; paymentId?: string; providerTxnId?: string; amount?: number; actorId?: string; note?: string }) {
    const result = await this.db.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: input.orderId }, select: { id: true, code: true, userId: true, status: true, grandTotal: true, items: { select: { id: true, productType: true, designId: true, product: { select: { templateId: true, digitalFeatures: true } }, design: { select: { document: true, story: true, experience: true, templateVersionId: true } } } } } });
      if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
      if (input.amount != null && input.amount !== order.grandTotal) throw new BadRequestException('Số tiền thanh toán không khớp với đơn hàng');

      let paymentId = input.paymentId;
      if (paymentId) {
        const moved = await tx.payment.updateMany({ where: { id: paymentId, status: { in: ['PENDING', 'CANCELLED', 'FAILED'] } }, data: { status: 'SUCCEEDED', providerTxnId: input.providerTxnId, completedAt: new Date() } });
        if (!moved.count) return null; // already processed
      } else {
        const p = await tx.payment.create({ data: { orderId: order.id, provider: input.provider, status: 'SUCCEEDED', amount: order.grandTotal, reference: `${order.code.replace(/-/g, '')}M${randomBytes(3).toString('hex').toUpperCase()}`, completedAt: new Date() }, select: { id: true } });
        paymentId = p.id;
        await tx.payment.updateMany({ where: { orderId: order.id, status: 'PENDING' }, data: { status: 'CANCELLED', failureReason: 'Đã thanh toán bằng cách khác' } });
      }

      if (order.status !== 'PENDING_PAYMENT' && order.status !== 'CANCELLED') {
        // Paid twice (e.g. user retried in another tab): keep the money trail, flag for refund.
        this.logger.warn(`order ${order.code} received a second successful payment ${paymentId}`);
        return { order, duplicate: true };
      }

      const hasPhysical = order.items.some((i) => i.productType === 'PHYSICAL');
      await tx.order.update({ where: { id: order.id }, data: { status: hasPhysical ? 'IN_PRODUCTION' : 'COMPLETED', paidAt: new Date(), cancelledAt: null } });
      await tx.orderStatusEvent.create({ data: { orderId: order.id, from: order.status, to: 'PAID', note: input.note ?? `Thanh toán qua ${input.provider}`, actorId: input.actorId } });
      await tx.orderStatusEvent.create({ data: { orderId: order.id, from: 'PAID', to: hasPhysical ? 'IN_PRODUCTION' : 'COMPLETED', note: hasPhysical ? 'Chờ duyệt bản in' : 'Thiệp online đã được kích hoạt' } });

      for (const item of order.items) {
        if (item.productType === 'DIGITAL') {
          await tx.templateLicense.upsert({
            where: { orderItemId: item.id },
            create: { userId: order.userId, templateId: item.product.templateId, orderItemId: item.id, features: (item.product.digitalFeatures ?? undefined) as Prisma.InputJsonValue | undefined },
            update: { revokedAt: null },
          });
        } else if (item.productType === 'PHYSICAL' && item.design) {
          await tx.printJob.upsert({
            where: { orderItemId: item.id },
            create: { orderItemId: item.id, designSnapshot: { document: item.design.document, templateVersionId: item.design.templateVersionId } as Prisma.InputJsonValue, dueAt: new Date(Date.now() + 7 * 86400_000) },
            update: {},
          });
        }
      }
      return { order, duplicate: false };
    });

    if (result && !result.duplicate) {
      const o = result.order;
      await this.notifications.notify(o.userId, {
        type: 'order.paid',
        title: `Đã thanh toán đơn ${o.code}`,
        body: o.items.some((i) => i.productType === 'PHYSICAL') ? 'Cảm ơn bạn! Hãy xem và duyệt bản in để chúng tôi bắt đầu in thiệp.' : 'Cảm ơn bạn! Thiệp online đã sẵn sàng để gửi cho khách mời.',
        data: { orderCode: o.code },
        email: { subject: `Xác nhận thanh toán đơn hàng ${o.code}`, cta: { label: 'Xem đơn hàng', path: `/tai-khoan/don-hang/${o.code}` } },
      });
    }
    return result;
  }

  async list(userId: string) {
    return this.db.order.findMany({ where: { userId }, orderBy: { placedAt: 'desc' }, take: 100, select: orderListSelect });
  }

  async get(userId: string | null, code: string) {
    const order = await this.db.order.findFirst({
      where: { code, ...(userId ? { userId } : {}) },
      select: {
        id: true, code: true, status: true, currency: true, subtotal: true, discountTotal: true, shippingFee: true, grandTotal: true, shippingAddress: true, customerNote: true, placedAt: true, paidAt: true, cancelledAt: true,
        coupon: { select: { code: true } },
        items: { select: { id: true, name: true, productType: true, quantity: true, unitPrice: true, setupFees: true, lineTotal: true, configuration: true, design: { select: { id: true, title: true, document: true } }, printJob: { select: { id: true, status: true, proofApprovedAt: true, dueAt: true } }, license: { select: { id: true, grantedAt: true } } } },
        payments: { orderBy: { createdAt: 'desc' }, select: { id: true, provider: true, status: true, amount: true, createdAt: true, completedAt: true, failureReason: true } },
        shipments: { select: { id: true, carrier: true, trackingNumber: true, status: true, shippedAt: true, deliveredAt: true } },
        statusHistory: { orderBy: { createdAt: 'asc' }, select: { id: true, from: true, to: true, note: true, createdAt: true } },
      },
    });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
    const items = order.items.map((i) => {
      const doc = i.design?.document as { pages?: unknown[] } | undefined;
      return { ...i, design: i.design ? { id: i.design.id, title: i.design.title, preview: doc?.pages ? { ...doc, pages: doc.pages.slice(0, 1) } : null } : null };
    });
    const pendingBank = order.status === 'PENDING_PAYMENT' && order.payments[0]?.provider === 'BANK_TRANSFER' && order.payments[0]?.status === 'PENDING';
    return { ...order, items, bank: pendingBank ? this.bankInstructions(order.code, order.grandTotal) : null };
  }

  async cancel(userId: string, code: string) {
    const order = await this.db.order.findFirst({ where: { code, userId }, select: { id: true, status: true } });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
    if (order.status !== 'PENDING_PAYMENT') throw new BadRequestException('Chỉ huỷ được đơn hàng chưa thanh toán. Vui lòng liên hệ hỗ trợ.');
    await this.cancelPending(order.id, 'Khách hàng huỷ đơn', userId);
  }

  private async cancelPending(orderId: string, note: string, actorId?: string) {
    await this.db.$transaction(async (tx) => {
      const moved = await tx.order.updateMany({ where: { id: orderId, status: 'PENDING_PAYMENT' }, data: { status: 'CANCELLED', cancelledAt: new Date() } });
      if (!moved.count) return;
      await tx.payment.updateMany({ where: { orderId, status: 'PENDING' }, data: { status: 'CANCELLED', failureReason: note } });
      await tx.orderStatusEvent.create({ data: { orderId, from: 'PENDING_PAYMENT', to: 'CANCELLED', note, actorId } });
      const redemption = await tx.couponRedemption.findUnique({ where: { orderId } });
      if (redemption) {
        await tx.couponRedemption.delete({ where: { orderId } });
        await tx.coupon.update({ where: { id: redemption.couponId }, data: { usedCount: { decrement: 1 } } });
      }
    });
  }

  @Cron(CronExpression.EVERY_HOUR)
  async expirePending() {
    const stale = await this.db.order.findMany({ where: { status: 'PENDING_PAYMENT', placedAt: { lt: new Date(Date.now() - PENDING_TTL_HOURS * 3600_000) } }, select: { id: true }, take: 200 });
    for (const o of stale) await this.cancelPending(o.id, `Tự động huỷ sau ${PENDING_TTL_HOURS} giờ chưa thanh toán`);
    if (stale.length) this.logger.log(`cancelled ${stale.length} stale orders`);
  }

  /** Customer approves the print proof of one of their items. */
  async approveProof(userId: string, code: string, itemId: string) {
    const job = await this.db.printJob.findFirst({
      where: { orderItem: { id: itemId, order: { code, userId } } },
      select: { id: true, status: true, orderItem: { select: { design: { select: { document: true, templateVersionId: true, revision: true } } } } },
    });
    if (!job) throw new NotFoundException('Không tìm thấy bản in');
    if (job.status !== 'AWAITING_PROOF') throw new BadRequestException('Bản in này đã được duyệt');
    // What the customer sees and approves now is exactly what gets printed.
    const d = job.orderItem.design;
    const moved = await this.db.printJob.updateMany({
      where: { id: job.id, status: 'AWAITING_PROOF' },
      data: { status: 'PROOF_APPROVED', proofApprovedAt: new Date(), ...(d ? { designSnapshot: { document: d.document, templateVersionId: d.templateVersionId, revision: d.revision } as Prisma.InputJsonValue } : {}) },
    });
    if (!moved.count) throw new BadRequestException('Bản in này đã được duyệt');
  }
}

export type PaymentNext =
  | { kind: 'redirect'; url: string }
  | { kind: 'paid' }
  | { kind: 'bank'; bankName: string; accountNo: string; accountName: string; amount: number; note: string; qrUrl: string | null };
