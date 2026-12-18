import '../src/load-env.js';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { APP_CONFIG, loadConfig } from '../src/core/config/env.js';
import { PrismaService } from '../src/core/prisma/prisma.service.js';
import { vnpaySign } from '../src/payments/gateways.js';

/**
 * Design → cart → checkout → signed VNPay IPN → licence + print job, and the
 * bank-transfer / cancel path. Runs against the real database with sandbox
 * gateway credentials injected; cleans up after itself.
 */
describe('Commerce (e2e)', { timeout: 90_000 }, () => {
  let app: INestApplication<App>;
  let db: PrismaService;
  const email = `e2e-shop-${Date.now()}@test.thiepmoi.local`;
  const SECRET = 'E2E-VNPAY-SECRET';
  let cookie = '';

  const agent = () => request(app.getHttpServer());

  beforeAll(async () => {
    const config = { ...loadConfig(), VNPAY_TMN_CODE: 'E2ETEST', VNPAY_HASH_SECRET: SECRET, BANK_NAME: 'Vietcombank', BANK_ACCOUNT_NO: '0123456789', BANK_ACCOUNT_NAME: 'CONG TY THIEP MOI', BANK_BIN: '970436' };
    const mod = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(APP_CONFIG).useValue(config).compile();
    app = mod.createNestApplication();
    configureApp(app);
    await app.init();
    db = app.get(PrismaService);
    const reg = await agent().post('/api/auth/register').send({ fullName: 'Khách Mua Thử', email, password: 'matkhau123' }).expect(201);
    cookie = ([] as string[]).concat(reg.headers['set-cookie'] ?? []).map((c) => c.split(';')[0]).join('; ');
  });

  afterAll(async () => {
    const user = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (user) {
      await db.payment.deleteMany({ where: { order: { userId: user.id } } });
      await db.order.deleteMany({ where: { userId: user.id } });
      await db.auditLog.deleteMany({ where: { actorId: user.id } });
      await db.user.delete({ where: { id: user.id } });
    }
    await app.close();
  });

  it('prices, sells and fulfils a design end to end', async () => {
    const tpl = await agent().get('/api/templates/hy-su-song-hy').expect(200);
    const digital = tpl.body.products.find((p: { type: string }) => p.type === 'DIGITAL');
    const physical = tpl.body.products.find((p: { type: string }) => p.type === 'PHYSICAL');
    const design = await agent().post('/api/designs').set('Cookie', cookie).send({ templateId: tpl.body.id }).expect(201);
    const designId: string = design.body.id;

    // quotes come from the same pricing code as the cart
    await agent().post('/api/cart/quote').send({ productId: physical.id, quantity: 10 }).expect(400);
    const quote = await agent().post('/api/cart/quote').send({ productId: physical.id, quantity: 100 }).expect(200);
    expect(quote.body.lineTotal).toBe(quote.body.unitPrice * 100 + quote.body.setupFees);
    await agent().post('/api/cart/quote').send({ productId: physical.id, quantity: 100, options: { PAPER: 'khong-ton-tai' } }).expect(400);

    // cart
    await agent().post('/api/cart/items').set('Cookie', cookie).send({ productId: physical.id, quantity: 100 }).expect(400); // print needs a design
    const d1 = await agent().post('/api/cart/items').set('Cookie', cookie).send({ productId: digital.id, designId, quantity: 1 }).expect(201);
    const d2 = await agent().post('/api/cart/items').set('Cookie', cookie).send({ productId: digital.id, designId, quantity: 1 }).expect(201);
    expect(d2.body.id).toBe(d1.body.id); // one licence per design
    await agent().post('/api/cart/items').set('Cookie', cookie).send({ productId: physical.id, designId, quantity: 100 }).expect(201);
    const cart = await agent().get('/api/cart').set('Cookie', cookie).expect(200);
    expect(cart.body.items).toHaveLength(2);
    expect(cart.body.totals.grandTotal).toBe(cart.body.totals.subtotal + cart.body.totals.shipping);
    expect(cart.body.canCheckout).toBe(true);
    expect((await agent().get('/api/cart/summary').set('Cookie', cookie)).body.itemCount).toBe(2);

    // checkout requires an address for printed cards
    await agent().post('/api/checkout').set('Cookie', cookie).send({ provider: 'VNPAY' }).expect(400);
    await agent().post('/api/checkout').set('Cookie', cookie).send({ provider: 'MOMO' }).expect(400); // not configured
    const addr = await agent().post('/api/me/addresses').set('Cookie', cookie).send({ recipient: 'Khách Mua Thử', phone: '0912345678', line1: '12 Hàng Bạc', district: 'Hoàn Kiếm', province: 'Hà Nội', isDefault: true }).expect(201);
    const checkout = await agent().post('/api/checkout').set('Cookie', cookie).send({ provider: 'VNPAY', addressId: addr.body.id }).expect(201);
    expect(checkout.body.next.kind).toBe('redirect');
    const code: string = checkout.body.code;
    expect((await agent().get('/api/cart').set('Cookie', cookie)).body.items).toHaveLength(0);

    // the browser return alone never marks the order paid
    let order = await agent().get(`/api/orders/${code}`).set('Cookie', cookie).expect(200);
    expect(order.body.status).toBe('PENDING_PAYMENT');

    // signed IPN from VNPay
    const sent = Object.fromEntries(new URL(checkout.body.next.url).searchParams);
    const ipn: Record<string, string> = { vnp_TmnCode: sent.vnp_TmnCode, vnp_Amount: sent.vnp_Amount, vnp_TxnRef: sent.vnp_TxnRef, vnp_OrderInfo: sent.vnp_OrderInfo, vnp_ResponseCode: '00', vnp_TransactionStatus: '00', vnp_TransactionNo: '14000001', vnp_BankCode: 'NCB', vnp_PayDate: '20270101120000' };
    const signed = { ...ipn, vnp_SecureHash: vnpaySign(ipn, SECRET) };
    const tampered = { ...ipn, vnp_Amount: '100', vnp_SecureHash: signed.vnp_SecureHash };
    expect((await agent().get('/api/payments/vnpay/ipn').query(tampered).expect(200)).body.RspCode).toBe('97');
    expect((await agent().get('/api/payments/vnpay/ipn').query(signed).expect(200)).body.RspCode).toBe('00');
    expect((await agent().get('/api/payments/vnpay/ipn').query(signed).expect(200)).body.RspCode).toBe('02'); // idempotent

    order = await agent().get(`/api/orders/${code}`).set('Cookie', cookie).expect(200);
    expect(order.body.status).toBe('IN_PRODUCTION');
    expect(order.body.shippingAddress.province).toBe('Hà Nội');
    const digitalItem = order.body.items.find((i: { productType: string }) => i.productType === 'DIGITAL');
    const printItem = order.body.items.find((i: { productType: string }) => i.productType === 'PHYSICAL');
    expect(digitalItem.license).not.toBeNull();
    expect(printItem.printJob.status).toBe('AWAITING_PROOF');

    const unlocked = await agent().get(`/api/designs/${designId}`).set('Cookie', cookie).expect(200);
    expect(unlocked.body.license).not.toBeNull();
    expect(unlocked.body.hasPrintOrder).toBe(true);

    await agent().post(`/api/orders/${code}/items/${printItem.id}/approve-proof`).set('Cookie', cookie).expect(204);
    await agent().post(`/api/orders/${code}/items/${printItem.id}/approve-proof`).set('Cookie', cookie).expect(400);
    await agent().post(`/api/orders/${code}/cancel`).set('Cookie', cookie).expect(400); // paid orders are not self-cancelled

    const notes = await agent().get('/api/notifications').set('Cookie', cookie).expect(200);
    expect(notes.body.items.some((n: { type: string }) => n.type === 'order.paid')).toBe(true);
  });

  it('offers bank transfer instructions and lets a pending order be cancelled', async () => {
    const tpl = await agent().get('/api/templates/hy-su-song-hy').expect(200);
    const digital = tpl.body.products.find((p: { type: string }) => p.type === 'DIGITAL');
    const design = await agent().post('/api/designs').set('Cookie', cookie).send({ templateId: tpl.body.id }).expect(201);
    await agent().post('/api/cart/items').set('Cookie', cookie).send({ productId: digital.id, designId: design.body.id, quantity: 1 }).expect(201);
    const res = await agent().post('/api/checkout').set('Cookie', cookie).send({ provider: 'BANK_TRANSFER' }).expect(201);
    expect(res.body.next).toMatchObject({ kind: 'bank', accountNo: '0123456789', amount: digital.basePrice });
    expect(res.body.next.qrUrl).toContain('970436-0123456789');

    const order = await agent().get(`/api/orders/${res.body.code}`).set('Cookie', cookie).expect(200);
    expect(order.body.bank.note).toBe(res.body.code.replace(/-/g, ' '));

    await agent().post(`/api/orders/${res.body.code}/cancel`).set('Cookie', cookie).expect(204);
    const after = await agent().get(`/api/orders/${res.body.code}`).set('Cookie', cookie).expect(200);
    expect(after.body.status).toBe('CANCELLED');
    expect(after.body.payments[0].status).toBe('CANCELLED');

    const list = await agent().get('/api/orders').set('Cookie', cookie).expect(200);
    expect(list.body).toHaveLength(2);
  });
});
