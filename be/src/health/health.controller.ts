import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { Public } from '../core/auth/auth.decorators.js';
import { PrismaService } from '../core/prisma/prisma.service.js';
import { Mailer } from '../core/mail/mailer.js';
import { StorageService } from '../core/storage/storage.service.js';

@Public()
@Controller('health')
export class HealthController {
  constructor(
    private readonly db: PrismaService,
    private readonly mailer: Mailer,
    private readonly storage: StorageService,
  ) {}

  @Get()
  async check() {
    try {
      await this.db.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException({ status: 'error', database: 'down' });
    }
    return { status: 'ok', database: 'up', storage: this.storage.provider, mail: this.mailer.isConfigured ? 'resend' : 'log' };
  }
}
