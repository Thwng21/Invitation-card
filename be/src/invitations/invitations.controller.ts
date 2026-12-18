import { Body, Controller, Delete, Get, Header, HttpCode, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { z } from 'zod';
import { CurrentUser, Public, type AuthUser } from '../core/auth/auth.decorators.js';
import * as s from './invitations.schemas.js';
import { InvitationsService } from './invitations.service.js';
import { PublicInvitationsService } from './public.service.js';

@Controller('invitations')
export class InvitationsController {
  constructor(private readonly invitations: InvitationsService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body({ schema: s.createInvitationSchema }) body: z.infer<typeof s.createInvitationSchema>) {
    return this.invitations.create(user.id, body);
  }

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.invitations.list(user.id);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', { schema: s.idParam }) id: string) {
    return this.invitations.get(user.id, id);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthUser, @Param('id', { schema: s.idParam }) id: string, @Body({ schema: s.updateInvitationSchema }) body: z.infer<typeof s.updateInvitationSchema>) {
    return this.invitations.update(user.id, id, body);
  }

  @Post(':id/publish')
  @HttpCode(200)
  publish(@CurrentUser() user: AuthUser, @Param('id', { schema: s.idParam }) id: string) {
    return this.invitations.publish(user.id, id);
  }

  @Post(':id/status')
  @HttpCode(204)
  status(@CurrentUser() user: AuthUser, @Param('id', { schema: s.idParam }) id: string, @Body({ schema: s.statusSchema }) body: z.infer<typeof s.statusSchema>) {
    return this.invitations.setStatus(user.id, id, body.status);
  }

  @Get(':id/stats')
  stats(@CurrentUser() user: AuthUser, @Param('id', { schema: s.idParam }) id: string) {
    return this.invitations.stats(user.id, id);
  }

  @Get(':id/messages')
  messages(@CurrentUser() user: AuthUser, @Param('id', { schema: s.idParam }) id: string) {
    return this.invitations.messages(user.id, id);
  }

  @Get(':id/guests')
  guests(@CurrentUser() user: AuthUser, @Param('id', { schema: s.idParam }) id: string) {
    return this.invitations.guests(user.id, id);
  }

  @Get(':id/guests.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="danh-sach-khach.csv"')
  exportCsv(@CurrentUser() user: AuthUser, @Param('id', { schema: s.idParam }) id: string) {
    return this.invitations.exportCsv(user.id, id);
  }

  @Post(':id/guests')
  addGuest(@CurrentUser() user: AuthUser, @Param('id', { schema: s.idParam }) id: string, @Body({ schema: s.guestSchema }) body: z.infer<typeof s.guestSchema>) {
    return this.invitations.addGuest(user.id, id, body);
  }

  @Post(':id/guests/import')
  @HttpCode(200)
  importCsv(@CurrentUser() user: AuthUser, @Param('id', { schema: s.idParam }) id: string, @Body({ schema: s.importSchema }) body: z.infer<typeof s.importSchema>) {
    return this.invitations.importCsv(user.id, id, body.fileName, body.csv, body.dryRun);
  }

  @Post(':id/guests/delete')
  @HttpCode(200)
  removeGuests(@CurrentUser() user: AuthUser, @Param('id', { schema: s.idParam }) id: string, @Body({ schema: s.guestIdsSchema }) body: z.infer<typeof s.guestIdsSchema>) {
    return this.invitations.removeGuests(user.id, id, body.guestIds);
  }

  @Post(':id/guests/mark-sent')
  @HttpCode(200)
  markSent(@CurrentUser() user: AuthUser, @Param('id', { schema: s.idParam }) id: string, @Body({ schema: s.markSentSchema }) body: z.infer<typeof s.markSentSchema>) {
    return this.invitations.markSent(user.id, id, body.guestIds, body.channel);
  }

  @Post(':id/guests/send-email')
  @HttpCode(200)
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  sendEmail(@CurrentUser() user: AuthUser, @Param('id', { schema: s.idParam }) id: string, @Body({ schema: s.sendEmailSchema }) body: z.infer<typeof s.sendEmailSchema>) {
    return this.invitations.sendEmails(user.id, id, body.guestIds, body.message);
  }

  @Patch(':id/guests/:guestId')
  updateGuest(@CurrentUser() user: AuthUser, @Param('id', { schema: s.idParam }) id: string, @Param('guestId', { schema: s.idParam }) guestId: string, @Body({ schema: s.updateGuestSchema }) body: z.infer<typeof s.updateGuestSchema>) {
    return this.invitations.updateGuest(user.id, id, guestId, body);
  }

  @Delete(':id/guests/:guestId')
  @HttpCode(204)
  async removeGuest(@CurrentUser() user: AuthUser, @Param('id', { schema: s.idParam }) id: string, @Param('guestId', { schema: s.idParam }) guestId: string) {
    await this.invitations.removeGuests(user.id, id, [guestId]);
  }

  @Post(':id/guests/:guestId/reset-link')
  @HttpCode(200)
  resetLink(@CurrentUser() user: AuthUser, @Param('id', { schema: s.idParam }) id: string, @Param('guestId', { schema: s.idParam }) guestId: string) {
    return this.invitations.resetLink(user.id, id, guestId);
  }
}

/** What guests reach. Rate-limited per IP; no session required. */
@Controller('public/invitations')
@Public()
export class PublicInvitationsController {
  constructor(private readonly pub: PublicInvitationsService) {}

  @Get(':slug')
  view(@Param('slug', { schema: s.slugParam }) slug: string, @Query({ schema: s.publicViewQuery }) q: z.infer<typeof s.publicViewQuery>) {
    return this.pub.view(slug, q.guest, q.passcode);
  }

  @Post(':slug/views')
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  recordView(@Param('slug', { schema: s.slugParam }) slug: string, @Body({ schema: s.recordViewSchema }) body: z.infer<typeof s.recordViewSchema>, @Req() req: Request) {
    return this.pub.recordView(slug, body, { ip: req.ip, userAgent: req.headers['user-agent'] });
  }

  @Post('views/:viewId/progress')
  @HttpCode(204)
  @Throttle({ default: { ttl: 60_000, limit: 60 } })
  progress(@Param('viewId', { schema: s.idParam }) viewId: string, @Body({ schema: s.progressSchema }) body: z.infer<typeof s.progressSchema>) {
    return this.pub.progress(viewId, body.sessionKey, body);
  }

  @Post(':slug/rsvp')
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  rsvp(@Param('slug', { schema: s.slugParam }) slug: string, @Body({ schema: s.rsvpSchema }) body: z.infer<typeof s.rsvpSchema>) {
    return this.pub.rsvp(slug, body);
  }
}
