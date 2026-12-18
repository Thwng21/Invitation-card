import { StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { APP_CONFIG, type AppConfig } from './core/config/env.js';
import { AllExceptionsFilter } from './core/http/exception.filter.js';
import { LOCAL_UPLOAD_DIR } from './core/storage/storage.service.js';

/** HTTP wiring shared by main.ts and e2e tests. */
export function configureApp(app: INestApplication): void {
  const express = app as NestExpressApplication;
  const config = app.get<AppConfig>(APP_CONFIG);

  app.setGlobalPrefix('api');
  app.use(cookieParser());
  express.useBodyParser('json', { limit: '5mb' }); // design documents
  express.useBodyParser('urlencoded', { extended: true, limit: '1mb' });
  express.disable('x-powered-by');
  express.set('trust proxy', 1);
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableCors({ origin: [config.APP_URL], credentials: true });

  // Security headers for API responses
  express.use((_req: unknown, res: { setHeader(k: string, v: string): void }, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    next();
  });

  if (config.storage === 'local') {
    express.useStaticAssets(LOCAL_UPLOAD_DIR, { prefix: '/uploads/', maxAge: '30d', immutable: true, index: false });
  }
}
