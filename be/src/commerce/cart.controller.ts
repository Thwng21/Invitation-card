import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, Public, type AuthUser } from '../core/auth/auth.decorators.js';
import { addCartItemSchema, couponSchema, idParam, quoteSchema, updateCartItemSchema } from './commerce.schemas.js';
import { CartService } from './cart.service.js';

@Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  view(@CurrentUser() user: AuthUser) {
    return this.cart.view(user.id);
  }

  @Get('summary')
  summary(@CurrentUser() user: AuthUser) {
    return this.cart.summary(user.id);
  }

  @Public()
  @Post('quote')
  @HttpCode(200)
  quote(@Body({ schema: quoteSchema }) body: z.infer<typeof quoteSchema>) {
    return this.cart.quote(body);
  }

  @Post('items')
  add(@CurrentUser() user: AuthUser, @Body({ schema: addCartItemSchema }) body: z.infer<typeof addCartItemSchema>) {
    return this.cart.add(user.id, body);
  }

  @Patch('items/:id')
  update(@CurrentUser() user: AuthUser, @Param('id', { schema: idParam }) id: string, @Body({ schema: updateCartItemSchema }) body: z.infer<typeof updateCartItemSchema>) {
    return this.cart.update(user.id, id, body);
  }

  @Delete('items/:id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id', { schema: idParam }) id: string) {
    return this.cart.remove(user.id, id);
  }

  @Post('coupon')
  @HttpCode(200)
  coupon(@CurrentUser() user: AuthUser, @Body({ schema: couponSchema }) body: z.infer<typeof couponSchema>) {
    return this.cart.applyCoupon(user.id, body.code);
  }

  @Delete('coupon')
  removeCoupon(@CurrentUser() user: AuthUser) {
    return this.cart.removeCoupon(user.id);
  }
}
