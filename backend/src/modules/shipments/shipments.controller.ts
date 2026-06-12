import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { ShipmentsService } from './shipments.service';
import { LoadingPlansService } from '../loading-plans/loading-plans.service';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { UpdateShipmentDto } from './dto/update-shipment.dto';
import { AddItemToShipmentDto } from './dto/add-item.dto';
import { AddContainerToShipmentDto } from './dto/add-container.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('shipments')
export class ShipmentsController {
  constructor(
    private readonly shipmentsService: ShipmentsService,
    private readonly loadingPlansService: LoadingPlansService,
  ) {}

  @Get('dashboard')
  getDashboard(@CurrentUser() user: any) {
    return this.shipmentsService.getDashboardStats(user);
  }

  @Get()
  findAll(@CurrentUser() user: any) {
    return this.shipmentsService.findAll(user);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.shipmentsService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateShipmentDto, @CurrentUser() user: any) {
    return this.shipmentsService.create(dto, user);
  }

  @Put(':id')
  @Roles(Role.MANAGER, Role.ADMIN)
  update(@Param('id') id: string, @Body() dto: UpdateShipmentDto, @CurrentUser() user: any) {
    return this.shipmentsService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(Role.MANAGER, Role.ADMIN)
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.shipmentsService.remove(id, user.id);
  }

  // ── Items ──────────────────────────────────────────────────────────────────

  @Post(':id/items')
  addItem(
    @Param('id') id: string,
    @Body() dto: AddItemToShipmentDto,
    @CurrentUser() user: any,
  ) {
    return this.shipmentsService.addItem(id, dto, user.id);
  }

  @Delete(':id/items/:shipmentItemId')
  removeItem(
    @Param('id') id: string,
    @Param('shipmentItemId') shipmentItemId: string,
  ) {
    return this.shipmentsService.removeItem(id, shipmentItemId);
  }

  // ── Multi-container ────────────────────────────────────────────────────────

  @Get(':id/containers')
  listContainers(@Param('id') id: string) {
    return this.shipmentsService.listContainers(id);
  }

  @Post(':id/containers')
  @Roles(Role.MANAGER, Role.ADMIN)
  addContainer(
    @Param('id') id: string,
    @Body() dto: AddContainerToShipmentDto,
    @CurrentUser() user: any,
  ) {
    return this.shipmentsService.addContainer(id, dto, user.id);
  }

  @Delete(':id/containers/:containerId')
  @Roles(Role.MANAGER, Role.ADMIN)
  removeContainer(
    @Param('id') id: string,
    @Param('containerId') containerId: string,
  ) {
    return this.shipmentsService.removeContainer(id, containerId);
  }

  // ── Optimization ──────────────────────────────────────────────────────────

  @Post(':id/optimize')
  optimize(@Param('id') id: string, @CurrentUser() user: any) {
    return this.loadingPlansService.optimize(id, user.id);
  }
}
