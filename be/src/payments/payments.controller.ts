import { Body, Controller, Get, HttpCode, Inject, Logger, Post, Query } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { z } from 'zod';
import { Public } from '../core/auth/auth.decorators.js';
import { APP_CONFIG, type AppConfig } from '../core/config/env.js';
import { PrismaService } from '../core/prisma/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { OrdersService } from '../commerce/orders.service.js';
import { momoVerifyIpn, vnpayVerify } from './gateways.js';

const vnpQuery = z.record(z.string(), z.string());
const momoBody = z.record(z.string(), z.unknown());

/**
 * Provider callbacks. Order state changes ONLY from these signature-checked
 * server-to-server notifications (or an admin confirming a bank transfer).
 * The browser return URL is used for display, never to mark an order paid.
 */
@Controller('payments')
@SkipThrottle()
export class PaymentsController {
  private readonly logger = new Logger(PaymentsController.name);

  constructor(
    private readonly db: PrismaService,
    private readonly orders: OrdersService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** VNPay IPN: must answer with { RspCode, Message } as documented by VNPay. */
  @Public()
  @Get('vnpay/ipn')
  async vnpayIpn(@Query({ schema: vnpQuery }) q: Record<string, string>) {
    const secret = this.config.VNPAY_HASH_SECRET;
    const valid = Boolean(secret) && vnpayVerify(q, secret!);
    const payment = q.vnp_TxnRef ? await this.db.payment.findUnique({ where: { reference: q.vnp_TxnRef }, select: { id: true, orderId: true, amount: true, status: true } }) : null;
    if (payment) await this.db.paymentEvent.create({ data: { paymentId: payment.id, type: 'ipn', signatureValid: valid, payload: q as Prisma.InputJsonValue } });
    if (!valid) return { RspCode: '97', Message: 'Invalid signature' };
    if (!payment) return { RspCode: '01', Message: 'Order not found' };
    if (Number(q.vnp_Amount) !== payment.amount * 100) return { RspCode: '04', Message: 'Invalid amount' };
    if (payment.status === 'SUCCEEDED') return { RspCode: '02', Message: 'Order already confirmed' };

    if (q.vnp_ResponseCode === '00' && q.vnp_TransactionStatus === '00') {
      await this.orders.markPaid({ orderId: payment.orderId, provider: 'VNPAY', paymentId: payment.id, providerTxnId: q.vnp_TransactionNo, amount: payment.amount });
    } else {
      await this.db.payment.updateMany({ where: { id: payment.id, status: 'PENDING' }, data: { status: 'FAILED', failureReason: `VNPay mã ${q.vnp_ResponseCode}` } });
    }
    return { RspCode: '00', Message: 'Confirm Success' };
  }

  /** MoMo IPN: answer 204 quickly; MoMo retries on anything else. */
  @Public()
  @Post('momo/ipn')
  @HttpCode(204)
  async momoIpn(@Body({ schema: momoBody }) body: Record<string, unknown>) {
    const c = this.config;
    const valid = Boolean(c.MOMO_ACCESS_KEY && c.MOMO_SECRET_KEY) && momoVerifyIpn(body, c.MOMO_ACCESS_KEY!, c.MOMO_SECRET_KEY!);
    const reference = typeof body.orderId === 'string' ? body.orderId : '';
    const payment = reference ? await this.db.payment.findUnique({ where: { reference }, select: { id: true, orderId: true, amount: true, status: true } }) : null;
    if (payment) await this.db.paymentEvent.create({ data: { paymentId: payment.id, type: 'ipn', signatureValid: valid, payload: body as Prisma.InputJsonValue } });
    if (!valid || !payment) {
      this.logger.warn(`MoMo IPN rejected (valid=${valid}, ref=${reference})`);
      return;
    }
    if (Number(body.amount) !== payment.amount) return;
    if (Number(body.resultCode) === 0) {
      await this.orders.markPaid({ orderId: payment.orderId, provider: 'MOMO', paymentId: payment.id, providerTxnId: String(body.transId ?? ''), amount: payment.amount });
    } else {
      await this.db.payment.updateMany({ where: { id: payment.id, status: 'PENDING' }, data: { status: 'FAILED', failureReason: String(body.message ?? `MoMo mã ${String(body.resultCode)}`) } });
    }
  }

  /**
   * Return page helper: tells the browser which order a provider redirect
   * belongs to and its current state. Read-only.
   */
  @Public()
  @Get('lookup')
  async lookup(@Query({ schema: z.object({ ref: z.string().regex(/^[A-Z0-9]{8,40}$/) }) }) q: { ref: string }) {
    const p = await this.db.payment.findUnique({ where: { reference: q.ref }, select: { status: true, order: { select: { code: true, status: true } } } });
    return p ? { orderCode: p.order.code, orderStatus: p.order.status, paymentStatus: p.status } : null;
  }
}
