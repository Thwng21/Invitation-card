import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { createObserveModule } from '@nestjs/observe';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { DesignsModule } from './designs/designs.module.js';
import { CmsModule } from './cms/cms.module.js';
import { CommerceModule } from './commerce/commerce.module.js';
import { InvitationsModule } from './invitations/invitations.module.js';
import { AuthGuard } from './core/auth/auth.guard.js';
import { CoreModule } from './core/core.module.js';
import { HealthController } from './health/health.controller.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // Traces, logs, metrics and errors. Run `npx @nestjs/observe link` to write the key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'be',
    }),
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 300 }]),
    ScheduleModule.forRoot(),
    CoreModule,
    AuthModule,
    CatalogModule,
    DesignsModule,
    CmsModule,
    CommerceModule,
    InvitationsModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useExisting: AuthGuard },
  ],
})
export class AppModule {}
