import { Controller, Get, Param } from '@nestjs/common';
import { LoadingPlansService } from './loading-plans.service';

@Controller('loading-plans')
export class LoadingPlansController {
  constructor(private readonly loadingPlansService: LoadingPlansService) {}

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.loadingPlansService.findOne(id);
  }
}
