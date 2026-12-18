import { Module } from '@nestjs/common';
import { CmsController } from './cms.controller.js';
import { CmsService } from './cms.service.js';
import { NewsletterService } from './newsletter.service.js';

@Module({
  controllers: [CmsController],
  providers: [CmsService, NewsletterService],
})
export class CmsModule {}
