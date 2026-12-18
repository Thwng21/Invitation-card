import { Body, Controller, Get, HttpCode, Param, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import { CurrentUser, Public, type AuthUser } from '../core/auth/auth.decorators.js';
import { PrismaService } from '../core/prisma/prisma.service.js';
import { checkoutSchema, idParam, orderCodeParam, payOrderSchema } from './commerce.schemas.js';
import { OrdersService } from './orders.service.js';

@Controller()
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly db: PrismaService,
  ) {}

  @Public()
  @Get('payments/providers')
  providers() {
    return this.orders.providers().map(({ id, name, description, enabled }) => ({ id, name, description, enabled }));
  }

  @Post('checkout')
  checkout(@CurrentUser() user: AuthUser, @Body({ schema: checkoutSchema }) body: z.infer<typeof checkoutSchema>, @Req() req: Request) {
    return this.orders.checkout(user.id, body, req.ip);
  }

  @Get('orders')
  list(@CurrentUser() user: AuthUser) {
    return this.orders.list(user.id);
  }

  @Get('orders/:code')
  get(@CurrentUser() user: AuthUser, @Param('code', { schema: orderCodeParam }) code: string) {
    return this.orders.get(user.id, code);
  }

  /** Retry or switch the payment method of a pending order. */
  @Post('orders/:code/pay')
  @HttpCode(200)
  async pay(@CurrentUser() user: AuthUser, @Param('code', { schema: orderCodeParam }) code: string, @Body({ schema: payOrderSchema }) body: z.infer<typeof payOrderSchema>, @Req() req: Request) {
    const order = await this.db.order.findFirst({ where: { code, userId: user.id }, select: { id: true } });
    if (!order) return this.orders.get(user.id, code); // throws 404
    return this.orders.startPayment(order.id, body.provider, req.ip);
  }

  @Post('orders/:code/cancel')
  @HttpCode(204)
  cancel(@CurrentUser() user: AuthUser, @Param('code', { schema: orderCodeParam }) code: string) {
    return this.orders.cancel(user.id, code);
  }

  @Post('orders/:code/items/:itemId/approve-proof')
  @HttpCode(204)
  approve(@CurrentUser() user: AuthUser, @Param('code', { schema: orderCodeParam }) code: string, @Param('itemId', { schema: idParam }) itemId: string) {
    return this.orders.approveProof(user.id, code, itemId);
  }
}
