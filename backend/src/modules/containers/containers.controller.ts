import { Controller, Get, Post, Put, Delete, Body, Param } from '@nestjs/common';
import { Role } from '@prisma/client';
import { ContainersService } from './containers.service';
import { CreateContainerDto } from './dto/create-container.dto';
import { UpdateContainerDto } from './dto/update-container.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('containers')
export class ContainersController {
  constructor(private readonly containersService: ContainersService) {}

  @Get()
  findAll(@CurrentUser() user: any) {
    return this.containersService.findAll(user);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.containersService.findOne(id);
  }

  @Post()
  @Roles(Role.MANAGER, Role.ADMIN)
  create(@Body() dto: CreateContainerDto, @CurrentUser() user: any) {
    return this.containersService.create(dto, user);
  }

  @Put(':id')
  @Roles(Role.MANAGER, Role.ADMIN)
  update(@Param('id') id: string, @Body() dto: UpdateContainerDto, @CurrentUser() user: any) {
    return this.containersService.update(id, dto, user.id);
  }

  @Delete(':id')
  @Roles(Role.MANAGER, Role.ADMIN)
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.containersService.remove(id, user.id);
  }
}
