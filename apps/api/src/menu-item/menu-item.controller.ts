import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { TenantId } from '../auth/decorators/tenant-id.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';

import {
  CreateMenuItemDto,
  MenuItemPaginationQueryDto,
  UpdateMenuItemDto,
} from './dto';
import { MenuItemService } from './menu-item.service';

@Controller('menu-items')
@UseGuards(JwtAuthGuard, TenantGuard)
export class MenuItemController {
  constructor(private readonly menuItemService: MenuItemService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@TenantId() tenantId: string, @Body() dto: CreateMenuItemDto) {
    return this.menuItemService.create({ ...dto, tenantId });
  }

  @Get()
  findAll(
    @TenantId() tenantId: string,
    @Query() query: MenuItemPaginationQueryDto,
  ) {
    return this.menuItemService.findAll(tenantId, query);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
  ) {
    return this.menuItemService.findOne(id, tenantId);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
    @Body() dto: UpdateMenuItemDto,
  ) {
    return this.menuItemService.update(id, tenantId, dto);
  }

  @Patch(':id/availability')
  toggleAvailability(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
  ) {
    return this.menuItemService.toggleAvailability(id, tenantId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string, @TenantId() tenantId: string) {
    return this.menuItemService.remove(id, tenantId);
  }
}
