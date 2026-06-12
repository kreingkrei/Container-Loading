import { Module } from '@nestjs/common';
import { LoadingPlansController } from './loading-plans.controller';
import { LoadingPlansService } from './loading-plans.service';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [AuditModule],
  controllers: [LoadingPlansController],
  providers: [LoadingPlansService],
  exports: [LoadingPlansService],
})
export class LoadingPlansModule {}
