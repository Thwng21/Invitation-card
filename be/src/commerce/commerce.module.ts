import { Module } from '@nestjs/common';
import { PaymentsController } from '../payments/payments.controller.js';
import { NotificationsController } from '../core/notify/notifications.controller.js';
import { CartController } from './cart.controller.js';
import { CartService } from './cart.service.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

@Module({
  controllers: [CartController, OrdersController, PaymentsController, NotificationsController],
  providers: [CartService, OrdersService],
  exports: [CartService, OrdersService],
})
export class CommerceModule {}
