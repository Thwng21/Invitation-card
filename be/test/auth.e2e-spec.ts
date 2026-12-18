import '../src/load-env.js';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/core/prisma/prisma.service.js';

/** Full sign-in lifecycle against the real database; cleans up after itself. */
describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  let db: PrismaService;
  const email = `e2e-${Date.now()}@test.thiepmoi.local`;

  const cookiesOf = (res: request.Response): string[] => ([] as string[]).concat(res.headers['set-cookie'] ?? []);
  const pick = (cookies: string[], name: string) => cookies.find((c) => c.startsWith(`${name}=`))?.split(';')[0];

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    configureApp(app);
    await app.init();
    db = app.get(PrismaService);
  });

  afterAll(async () => {
    await db.auditLog.deleteMany({ where: { actor: { email } } });
    await db.user.deleteMany({ where: { email } });
    await app.close();
  });

  it('validates registration input', async () => {
    const res = await request(app.getHttpServer()).post('/api/auth/register').send({ fullName: 'A', email: 'nope', password: 'short' }).expect(400);
    expect(res.body.message.join(' ')).toContain('Email');
  });

  it('registers, signs in, rotates refresh tokens, detects reuse and signs out', async () => {
    const server = app.getHttpServer();

    const reg = await request(server).post('/api/auth/register').send({ fullName: 'Nguyễn Văn Thử', email, password: 'matkhau123' }).expect(201);
    expect(reg.body).toMatchObject({ email, fullName: 'Nguyễn Văn Thử', role: 'CUSTOMER', emailVerified: false });
    expect(reg.body.passwordHash).toBeUndefined();
    const regCookies = cookiesOf(reg);
    expect(regCookies.join()).toContain('HttpOnly');

    await request(server).post('/api/auth/register').send({ fullName: 'Again', email, password: 'matkhau123' }).expect(409);

    // wrong password and unknown email get the same answer
    const bad1 = await request(server).post('/api/auth/login').send({ email, password: 'sai12345' }).expect(401);
    const bad2 = await request(server).post('/api/auth/login').send({ email: `x${email}`, password: 'sai12345' }).expect(401);
    expect(bad1.body.message).toBe(bad2.body.message);

    const login = await request(server).post('/api/auth/login').send({ email, password: 'matkhau123' }).expect(200);
    const at = pick(cookiesOf(login), 'tm_at')!;
    const rt1 = pick(cookiesOf(login), 'tm_rt')!;

    const me = await request(server).get('/api/auth/me').set('Cookie', at).expect(200);
    expect(me.body.email).toBe(email);

    const refreshed = await request(server).post('/api/auth/refresh').set('Cookie', rt1).expect(200);
    const rt2 = pick(cookiesOf(refreshed), 'tm_rt')!;
    expect(rt2).not.toBe(rt1);

    // Re-using the rotated token revokes the family, including rt2.
    await request(server).post('/api/auth/refresh').set('Cookie', rt1).expect(401);
    await request(server).post('/api/auth/refresh').set('Cookie', rt2).expect(401);

    await request(server).post('/api/auth/logout').set('Cookie', rt2).expect(204);
  });

  it('password reset answers the same for unknown emails', async () => {
    await request(app.getHttpServer()).post('/api/auth/forgot-password').send({ email: 'nobody@test.thiepmoi.local' }).expect(202);
    await request(app.getHttpServer()).post('/api/auth/reset-password').send({ token: 'x'.repeat(40), password: 'matkhau999' }).expect(400);
  });
});
