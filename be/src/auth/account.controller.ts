import { BadRequestException, Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, Patch, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { CurrentUser, type AuthUser } from '../core/auth/auth.decorators.js';
import { PrismaService } from '../core/prisma/prisma.service.js';
import { REFRESH_COOKIE } from '../core/auth/tokens.service.js';
import { addressSchema, changePasswordSchema, updateProfileSchema, type AddressInput, type UpdateProfileInput } from './auth.schemas.js';
import { AuthService, toSessionUser, userSelect } from './auth.service.js';
import { SessionsService } from './sessions.service.js';
import { z } from 'zod';

const idParam = z.string().min(1).max(64);

/** The signed-in user's own profile, password and address book. */
@Controller('me')
export class AccountController {
  constructor(
    private readonly db: PrismaService,
    private readonly auth: AuthService,
    private readonly sessions: SessionsService,
  ) {}

  @Patch()
  async update(@CurrentUser() user: AuthUser, @Body({ schema: updateProfileSchema }) body: UpdateProfileInput) {
    const row = await this.db.user.update({ where: { id: user.id }, data: body, select: userSelect });
    return toSessionUser(row);
  }

  @Post('password')
  @HttpCode(204)
  async changePassword(@CurrentUser() user: AuthUser, @Body({ schema: changePasswordSchema }) body: z.infer<typeof changePasswordSchema>, @Req() req: Request) {
    await this.auth.changePassword(user.id, body.currentPassword, body.newPassword);
    // Sign out every other device; keep this one.
    await this.sessions.revokeAll(user.id, (req as Request & { cookies?: Record<string, string> }).cookies?.[REFRESH_COOKIE]);
  }

  @Get('overview')
  async overview(@CurrentUser() user: AuthUser) {
    const [designs, invitations, orders, favorites, pendingRsvps] = await Promise.all([
      this.db.design.count({ where: { userId: user.id, status: { not: 'ARCHIVED' } } }),
      this.db.invitation.count({ where: { ownerId: user.id, status: { not: 'ARCHIVED' } } }),
      this.db.order.count({ where: { userId: user.id } }),
      this.db.favorite.count({ where: { userId: user.id } }),
      this.db.guest.count({ where: { invitation: { ownerId: user.id, status: 'PUBLISHED' }, rsvp: null, revokedAt: null } }),
    ]);
    return { designs, invitations, orders, favorites, pendingRsvps };
  }

  @Get('sessions')
  sessionsList(@CurrentUser() user: AuthUser) {
    return this.db.session.findMany({
      where: { userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, userAgent: true, ipAddress: true, createdAt: true },
    });
  }

  @Get('addresses')
  addresses(@CurrentUser() user: AuthUser) {
    return this.db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] });
  }

  @Post('addresses')
  async createAddress(@CurrentUser() user: AuthUser, @Body({ schema: addressSchema }) body: AddressInput) {
    return this.db.$transaction(async (tx) => {
      const count = await tx.address.count({ where: { userId: user.id } });
      if (count >= 20) throw new BadRequestException('Tối đa 20 địa chỉ');
      const isDefault = body.isDefault || count === 0;
      if (isDefault) await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
      return tx.address.create({ data: { ...body, isDefault, userId: user.id } });
    });
  }

  @Patch('addresses/:id')
  async updateAddress(@CurrentUser() user: AuthUser, @Param('id', { schema: idParam }) id: string, @Body({ schema: addressSchema.partial() }) body: Partial<AddressInput>) {
    return this.db.$transaction(async (tx) => {
      if (body.isDefault) await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
      const { count } = await tx.address.updateMany({ where: { id, userId: user.id }, data: body });
      if (!count) throw new NotFoundException('Không tìm thấy địa chỉ');
      return tx.address.findUniqueOrThrow({ where: { id } });
    });
  }

  @Delete('addresses/:id')
  @HttpCode(204)
  async deleteAddress(@CurrentUser() user: AuthUser, @Param('id', { schema: idParam }) id: string) {
    const { count } = await this.db.address.deleteMany({ where: { id, userId: user.id } });
    if (!count) throw new NotFoundException('Không tìm thấy địa chỉ');
  }
}
