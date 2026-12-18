import { Controller, Delete, Get, HttpCode, Param, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { CurrentUser, type AuthUser } from '../core/auth/auth.decorators.js';
import { AssetsService } from './assets.service.js';

const idParam = z.string().regex(/^[a-z0-9]{20,32}$/);

@Controller('assets')
export class AssetsController {
  constructor(private readonly assets: AssetsService) {}

  @Post('images')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 15 * 1024 * 1024, files: 1 } }))
  upload(@CurrentUser() user: AuthUser, @UploadedFile() file: { buffer: Buffer; mimetype: string; size: number; originalname: string }) {
    return this.assets.uploadImage(user.id, file);
  }

  @Get('images')
  list(@CurrentUser() user: AuthUser) {
    return this.assets.list(user.id);
  }

  @Delete('images/:id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id', { schema: idParam }) id: string) {
    return this.assets.remove(user.id, id);
  }
}
