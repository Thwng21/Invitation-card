import { Global, Module } from '@nestjs/common';
import { AuthGuard } from './auth/auth.guard.js';
import { TokensService } from './auth/tokens.service.js';
import { APP_CONFIG, loadConfig } from './config/env.js';
import { Mailer } from './mail/mailer.js';
import { NotificationsService } from './notify/notifications.service.js';
import { PrismaService } from './prisma/prisma.service.js';
import { StorageService } from './storage/storage.service.js';

/**
 * Infrastructure shared by every feature: configuration, database, tokens,
 * mail and storage. Global like ConfigModule/database modules usually are;
 * features stay in their own modules.
 */
@Global()
@Module({
  providers: [
    { provide: APP_CONFIG, useFactory: () => loadConfig() },
    PrismaService,
    TokensService,
    AuthGuard,
    Mailer,
    StorageService,
    NotificationsService,
  ],
  exports: [APP_CONFIG, PrismaService, TokensService, AuthGuard, Mailer, StorageService, NotificationsService],
})
export class CoreModule {}
