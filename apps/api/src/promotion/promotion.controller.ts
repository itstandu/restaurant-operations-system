import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { TenantId } from '../auth/decorators/tenant-id.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';

import {
  ApplyPromotionDto,
  CreatePromotionDto,
  UpdatePromotionDto,
} from './dto';
import { PromotionService } from './promotion.service';

@Controller('promotions')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PromotionController {
  constructor(private readonly promotionService: PromotionService) {}

  @Post()
  @RequirePermissions('promotion:create')
  create(@TenantId() tenantId: string, @Body() dto: CreatePromotionDto) {
    return this.promotionService.create(tenantId, dto);
  }

  @Get()
  @RequirePermissions('promotion:read')
  findAll(
    @TenantId() tenantId: string,
    @Query('isActive') isActive?: string,
    @Query('search') search?: string,
  ) {
    const filters: any = {};
    if (isActive !== undefined) {
      filters.isActive = isActive === 'true';
    }
    if (search) {
      filters.search = search;
    }

    return this.promotionService.findAll(tenantId, filters);
  }

  @Get(':id')
  @RequirePermissions('promotion:read')
  findOne(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.promotionService.findOne(tenantId, id);
  }

  @Patch(':id')
  @RequirePermissions('promotion:update')
  update(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdatePromotionDto,
  ) {
    return this.promotionService.update(tenantId, id, dto);
  }

  @Delete(':id')
  @RequirePermissions('promotion:delete')
  delete(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.promotionService.delete(tenantId, id);
  }

  @Post('apply')
  @RequirePermissions('promotion:read')
  applyPromotion(@TenantId() tenantId: string, @Body() dto: ApplyPromotionDto) {
    return this.promotionService.applyPromotion(tenantId, dto);
  }

  @Get('code/:code')
  @RequirePermissions('promotion:read')
  findByCode(@TenantId() tenantId: string, @Param('code') code: string) {
    return this.promotionService.findByCode(tenantId, code);
  }
}
