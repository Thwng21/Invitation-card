import { Module } from '@nestjs/common';
import { AssetsController } from '../assets/assets.controller.js';
import { AssetsService } from '../assets/assets.service.js';
import { DesignsController } from './designs.controller.js';
import { DesignsService } from './designs.service.js';

@Module({
  controllers: [DesignsController, AssetsController],
  providers: [DesignsService, AssetsService],
  exports: [DesignsService],
})
export class DesignsModule {}
