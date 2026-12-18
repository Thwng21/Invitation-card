import { Module } from '@nestjs/common';
import { AccountController } from './account.controller.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { SessionsService } from './sessions.service.js';

@Module({
  controllers: [AuthController, AccountController],
  providers: [AuthService, SessionsService],
  exports: [AuthService],
})
export class AuthModule {}
