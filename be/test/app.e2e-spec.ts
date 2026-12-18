import '../src/load-env.js';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

/** Runs against the database in DATABASE_URL (read-only requests). */
describe('Public API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health reports the database', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(res.body).toMatchObject({ status: 'ok', database: 'up' });
  });

  it('GET /api/categories lists the 16 seeded categories', async () => {
    const res = await request(app.getHttpServer()).get('/api/categories').expect(200);
    expect(res.body).toHaveLength(16);
    expect(res.body[0]).toMatchObject({ slug: 'wedding', name: 'Thiệp cưới' });
  });

  it('GET /api/templates validates query parameters', async () => {
    await request(app.getHttpServer()).get('/api/templates?sort=bogus').expect(400);
    const res = await request(app.getHttpServer()).get('/api/templates?sort=newest&limit=5').expect(200);
    expect(res.body).toMatchObject({ page: 1, limit: 5 });
  });

  it('protected routes require authentication', async () => {
    await request(app.getHttpServer()).get('/api/favorites').expect(401);
  });
});
