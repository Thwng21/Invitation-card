import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, type AuthUser } from '../core/auth/auth.decorators.js';
import { createDesignSchema, idParam, listDesignsQuery, saveDesignSchema, type SaveDesignInput } from './designs.schemas.js';
import { DesignsService } from './designs.service.js';

@Controller('designs')
export class DesignsController {
  constructor(private readonly designs: DesignsService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body({ schema: createDesignSchema }) body: z.infer<typeof createDesignSchema>) {
    return this.designs.create(user.id, body.templateId, body.title);
  }

  @Get()
  list(@CurrentUser() user: AuthUser, @Query({ schema: listDesignsQuery }) q: z.infer<typeof listDesignsQuery>) {
    return this.designs.list(user.id, q.status);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', { schema: idParam }) id: string) {
    return this.designs.get(user.id, id);
  }

  @Patch(':id')
  save(@CurrentUser() user: AuthUser, @Param('id', { schema: idParam }) id: string, @Body({ schema: saveDesignSchema }) body: SaveDesignInput) {
    return this.designs.save(user.id, id, body);
  }

  @Post(':id/duplicate')
  duplicate(@CurrentUser() user: AuthUser, @Param('id', { schema: idParam }) id: string) {
    return this.designs.duplicate(user.id, id);
  }

  @Post(':id/finalize')
  @HttpCode(200)
  finalize(@CurrentUser() user: AuthUser, @Param('id', { schema: idParam }) id: string) {
    return this.designs.setStatus(user.id, id, 'FINAL');
  }

  @Post(':id/reopen')
  @HttpCode(200)
  reopen(@CurrentUser() user: AuthUser, @Param('id', { schema: idParam }) id: string) {
    return this.designs.setStatus(user.id, id, 'DRAFT');
  }

  @Delete(':id')
  @HttpCode(200)
  archive(@CurrentUser() user: AuthUser, @Param('id', { schema: idParam }) id: string) {
    return this.designs.setStatus(user.id, id, 'ARCHIVED');
  }

  @Get(':id/revisions')
  revisions(@CurrentUser() user: AuthUser, @Param('id', { schema: idParam }) id: string) {
    return this.designs.revisions(user.id, id);
  }

  @Post(':id/revisions/:revisionId/restore')
  @HttpCode(200)
  restore(@CurrentUser() user: AuthUser, @Param('id', { schema: idParam }) id: string, @Param('revisionId', { schema: idParam }) revisionId: string) {
    return this.designs.restore(user.id, id, revisionId);
  }
}
