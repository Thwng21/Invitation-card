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

describe('Invitations (e2e)', { timeout: 120_000 }, () => {
  let app: INestApplication<App>;
  let db: PrismaService;
  const email = `e2e-inv-${Date.now()}@test.thiepmoi.local`;
  const SECRET = 'E2E-VNPAY-SECRET';
  let cookie = '';
  const agent = () => request(app.getHttpServer());

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(APP_CONFIG).useValue({ ...loadConfig(), VNPAY_TMN_CODE: 'E2ETEST', VNPAY_HASH_SECRET: SECRET }).compile();
    app = mod.createNestApplication();
    configureApp(app);
    await app.init();
    db = app.get(PrismaService);
    const reg = await agent().post('/api/auth/register').send({ fullName: 'Chủ Tiệc Thử', email, password: 'matkhau123' }).expect(201);
    cookie = ([] as string[]).concat(reg.headers['set-cookie'] ?? []).map((c) => c.split(';')[0]).join('; ');
  }, 60_000);

  afterAll(async () => {
    const user = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (user) {
      await db.invitation.deleteMany({ where: { ownerId: user.id } });
      await db.payment.deleteMany({ where: { order: { userId: user.id } } });
      await db.order.deleteMany({ where: { userId: user.id } });
      await db.auditLog.deleteMany({ where: { actorId: user.id } });
      await db.user.delete({ where: { id: user.id } });
    }
    await app.close();
  });

  async function buyDigital(designId: string, productId: string) {
    await agent().post('/api/cart/items').set('Cookie', cookie).send({ productId, designId, quantity: 1 }).expect(201);
    const co = await agent().post('/api/checkout').set('Cookie', cookie).send({ provider: 'VNPAY' }).expect(201);
    const sent = Object.fromEntries(new URL(co.body.next.url).searchParams);
    const ipn: Record<string, string> = { vnp_TmnCode: sent.vnp_TmnCode, vnp_Amount: sent.vnp_Amount, vnp_TxnRef: sent.vnp_TxnRef, vnp_ResponseCode: '00', vnp_TransactionStatus: '00', vnp_TransactionNo: '1' };
    await agent().get('/api/payments/vnpay/ipn').query({ ...ipn, vnp_SecureHash: vnpaySign(ipn, SECRET) }).expect(200);
  }

  it('runs the invitation lifecycle: licence → guests → publish → guest view → RSVP → stats', async () => {
    const tpl = await agent().get('/api/templates/hy-su-song-hy').expect(200);
    const digital = tpl.body.products.find((p: { type: string }) => p.type === 'DIGITAL');
    const design = await agent().post('/api/designs').set('Cookie', cookie).send({ templateId: tpl.body.id }).expect(201);
    const designId: string = design.body.id;

    await agent().post('/api/invitations').set('Cookie', cookie).send({ designId }).expect(403); // needs the online licence
    await buyDigital(designId, digital.id);

    const created = await agent().post('/api/invitations').set('Cookie', cookie).send({ designId, title: 'Đám cưới Minh Quân & Thu Hà' }).expect(201);
    const id: string = created.body.id;
    expect((await agent().post('/api/invitations').set('Cookie', cookie).send({ designId }).expect(201)).body).toEqual({ id, existing: true });

    let inv = await agent().get(`/api/invitations/${id}`).set('Cookie', cookie).expect(200);
    expect(inv.body.slug).toMatch(/^dam-cuoi-minh-quan-thu-ha/);
    expect(inv.body.status).toBe('DRAFT');
    expect(inv.body.eventStartsAt).not.toBeNull(); // read from the card's event_at field
    expect(inv.body.venues[0].name).toBeTruthy();
    const slug: string = inv.body.slug;

    // drafts are invisible to the public
    await agent().get(`/api/public/invitations/${slug}`).expect(404);

    // guests: one by hand, more by CSV (with a bad row)
    const g1 = await agent().post(`/api/invitations/${id}/guests`).set('Cookie', cookie).send({ fullName: 'Trần Văn Minh', salutation: 'Anh Minh và gia đình', maxCompanions: 2, group: 'Bạn đại học' }).expect(201);
    expect(g1.body.link).toMatch(new RegExp(`/i/${slug}/tran-van-minh-[a-z2-9]{10}$`));
    const csv = 'Họ tên;Xưng hô;Email;Nhóm\nLê Thị Hoa;Chị Hoa;hoa@example.com;Đồng nghiệp\nTrần Văn Minh;Minh (trùng tên);;\n;Không tên;;';
    const dry = await agent().post(`/api/invitations/${id}/guests/import`).set('Cookie', cookie).send({ csv, dryRun: true }).expect(200);
    expect(dry.body).toMatchObject({ valid: 2, errors: [{ row: 4 }] });
    const imp = await agent().post(`/api/invitations/${id}/guests/import`).set('Cookie', cookie).send({ csv, fileName: 'khach.csv' }).expect(200);
    expect(imp.body.imported).toBe(2);
    const guests = await agent().get(`/api/invitations/${id}/guests`).set('Cookie', cookie).expect(200);
    expect(guests.body.map((g: { slug: string }) => g.slug).sort()).toEqual(['le-thi-hoa', 'tran-van-minh', 'tran-van-minh-2']);

    // settings + publish
    await agent().patch(`/api/invitations/${id}`).set('Cookie', cookie).send({ privacy: 'PASSWORD' }).expect(400); // passcode required
    await agent().patch(`/api/invitations/${id}`).set('Cookie', cookie).send({ rsvpQuestions: [{ id: 'menu', label: 'Bạn ăn chay?', type: 'choice', options: ['Có', 'Không'], required: true }] }).expect(200);
    inv = await agent().post(`/api/invitations/${id}/publish`).set('Cookie', cookie).expect(200);
    expect(inv.body.status).toBe('PUBLISHED');

    // anonymous access is blocked for GUESTS_ONLY; the personal link works
    await agent().get(`/api/public/invitations/${slug}`).expect(403);
    const token = g1.body.link.split('/').pop();
    await agent().get(`/api/public/invitations/${slug}`).query({ guest: `tran-van-minh-${'a'.repeat(10)}` }).expect(403);
    const view = await agent().get(`/api/public/invitations/${slug}`).query({ guest: token }).expect(200);
    expect(view.body.guest).toEqual({ name: 'Trần Văn Minh', salutation: 'Anh Minh và gia đình', maxCompanions: 2 });
    expect(view.body.snapshot.document.pages.length).toBeGreaterThan(0);
    expect(view.body.rsvp.open).toBe(true);

    const sessionKey = 'sess_e2e_0123456789abcdef';
    const v = await agent().post(`/api/public/invitations/${slug}/views`).send({ guest: token, sessionKey, device: 'mobile' }).expect(201);
    const again = await agent().post(`/api/public/invitations/${slug}/views`).send({ guest: token, sessionKey, device: 'mobile' }).expect(201);
    expect(again.body.viewId).toBe(v.body.viewId); // reloads de-duplicated
    await agent().post(`/api/public/invitations/views/${v.body.viewId}/progress`).send({ sessionKey, maxSceneIndex: 3, durationMs: 42_000 }).expect(204);

    // RSVP rules
    await agent().post(`/api/public/invitations/${slug}/rsvp`).send({ guest: token, status: 'ATTENDING', companions: 5, answers: { menu: 'Có' } }).expect(400); // over the limit
    await agent().post(`/api/public/invitations/${slug}/rsvp`).send({ guest: token, status: 'ATTENDING', companions: 1 }).expect(400); // required question
    await agent().post(`/api/public/invitations/${slug}/rsvp`).send({ guest: token, status: 'ATTENDING', companions: 1, answers: { menu: 'Có' }, message: 'Chúc hai bạn trăm năm hạnh phúc!' }).expect(201);
    await agent().post(`/api/public/invitations/${slug}/rsvp`).send({ guest: token, status: 'ATTENDING', companions: 2, answers: { menu: 'Không' } }).expect(201); // change of mind = update
    await agent().post(`/api/public/invitations/${slug}/rsvp`).send({ name: 'Người lạ', status: 'ATTENDING' }).expect(403);

    const reread = await agent().get(`/api/public/invitations/${slug}`).query({ guest: token }).expect(200);
    expect(reread.body.rsvp.mine).toMatchObject({ status: 'ATTENDING', companions: 2 });

    // owner side
    const stats = await agent().get(`/api/invitations/${id}/stats`).set('Cookie', cookie).expect(200);
    expect(stats.body).toMatchObject({ guests: 3, opened: 1, responded: 1, rsvp: { attending: 1 }, headcount: 3, views: 1 });
    const g = (await agent().get(`/api/invitations/${id}/guests`).set('Cookie', cookie)).body.find((x: { id: string }) => x.id === g1.body.id);
    expect(g.deliveryStatus).toBe('OPENED');
    const csvOut = await agent().get(`/api/invitations/${id}/guests.csv`).set('Cookie', cookie).expect(200);
    expect(csvOut.text).toContain('Tham dự');

    // a reset link invalidates the old one
    await agent().post(`/api/invitations/${id}/guests/${g1.body.id}/reset-link`).set('Cookie', cookie).expect(200);
    await agent().get(`/api/public/invitations/${slug}`).query({ guest: token }).expect(403);

    // public link + passcode mode
    await agent().patch(`/api/invitations/${id}`).set('Cookie', cookie).send({ privacy: 'PASSWORD', passcode: 'hoahong' }).expect(200);
    await agent().get(`/api/public/invitations/${slug}`).expect(401);
    await agent().get(`/api/public/invitations/${slug}`).query({ passcode: 'sai' }).expect(401);
    const anon = await agent().get(`/api/public/invitations/${slug}`).query({ passcode: 'hoahong' }).expect(200);
    expect(anon.body.guest).toBeNull();
    expect(anon.body.messages[0].message).toContain('trăm năm');

    // another user cannot see it
    await agent().get(`/api/invitations/${id}`).expect(401);
  });
});
