import { Module } from '@nestjs/common';
import { ShipmentsController } from './shipments.controller';
import { ShipmentsService } from './shipments.service';
import { LoadingPlansModule } from '../loading-plans/loading-plans.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [LoadingPlansModule, AuditModule],
  controllers: [ShipmentsController],
  providers: [ShipmentsService],
  exports: [ShipmentsService],
})
export class ShipmentsModule {}
