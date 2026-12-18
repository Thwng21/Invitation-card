import { Module } from '@nestjs/common';
import { InvitationsController, PublicInvitationsController } from './invitations.controller.js';
import { InvitationsService } from './invitations.service.js';
import { PublicInvitationsService } from './public.service.js';

@Module({
  controllers: [InvitationsController, PublicInvitationsController],
  providers: [InvitationsService, PublicInvitationsService],
})
export class InvitationsModule {}
