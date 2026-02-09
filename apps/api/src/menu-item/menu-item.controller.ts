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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantId } from '../auth/decorators/tenant-id.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';

import {
  CreateMenuItemDto,
  MenuItemPaginationQueryDto,
  UpdateMenuItemDto,
} from './dto';
import { MenuItemService } from './menu-item.service';

@ApiTags('Menu Items')
@ApiBearerAuth()
@Controller('menu-items')
@UseGuards(JwtAuthGuard, TenantGuard)
export class MenuItemController {
  constructor(private readonly menuItemService: MenuItemService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create menu item' })
  create(@TenantId() tenantId: string, @Body() dto: CreateMenuItemDto) {
    return this.menuItemService.create({ ...dto, tenantId });
  }

  @Get()
  @ApiOperation({ summary: 'Get all menu items' })
  findAll(
    @TenantId() tenantId: string,
    @Query() query: MenuItemPaginationQueryDto,
  ) {
    return this.menuItemService.findAll(tenantId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get menu item by ID' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
  ) {
    return this.menuItemService.findOne(id, tenantId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update menu item' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
    @Body() dto: UpdateMenuItemDto,
  ) {
    return this.menuItemService.update(id, tenantId, dto);
  }

  @Patch(':id/availability')
  @ApiOperation({ summary: 'Toggle menu item availability' })
  toggleAvailability(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
  ) {
    return this.menuItemService.toggleAvailability(id, tenantId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete menu item' })
  remove(@Param('id', ParseUUIDPipe) id: string, @TenantId() tenantId: string) {
    return this.menuItemService.remove(id, tenantId);
  }
}
