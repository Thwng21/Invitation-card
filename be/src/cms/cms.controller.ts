import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { Public } from '../core/auth/auth.decorators.js';
import { CmsService } from './cms.service.js';
import { NewsletterService } from './newsletter.service.js';

const subscribeSchema = z.object({
  email: z.email().max(254),
  source: z.enum(['homepage', 'footer', 'checkout', 'blog']).optional(),
});
const confirmSchema = z.object({ token: z.string().min(10).max(200) });
const unsubscribeSchema = z.object({ email: z.email(), token: z.string().min(10).max(200) });

@Public()
@Controller()
export class CmsController {
  constructor(
    private readonly cms: CmsService,
    private readonly newsletter: NewsletterService,
  ) {}

  @Get('home')
  home() {
    return this.cms.home();
  }

  @Get('blog')
  posts() {
    return this.cms.listPosts();
  }

  @Get('blog/:slug')
  post(@Param('slug', { schema: z.string().regex(/^[a-z0-9-]{1,160}$/) }) slug: string) {
    return this.cms.getPost(slug);
  }

  @Post('newsletter/subscribe')
  @HttpCode(202)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  subscribe(@Body({ schema: subscribeSchema }) body: z.infer<typeof subscribeSchema>) {
    return this.newsletter.subscribe(body.email, body.source);
  }

  @Post('newsletter/confirm')
  @HttpCode(200)
  confirm(@Body({ schema: confirmSchema }) body: z.infer<typeof confirmSchema>) {
    return this.newsletter.confirm(body.token);
  }

  @Post('newsletter/unsubscribe')
  @HttpCode(200)
  unsubscribe(@Body({ schema: unsubscribeSchema }) body: z.infer<typeof unsubscribeSchema>) {
    return this.newsletter.unsubscribe(body.email, body.token);
  }
}
