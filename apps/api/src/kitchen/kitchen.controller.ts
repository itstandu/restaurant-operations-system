import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';

import { TenantId } from '../auth/decorators/tenant-id.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';

import {
  BatchUpdateItemStatusDto,
  KitchenOrdersQueryDto,
  UpdateItemStatusDto,
} from './dto';
import { KitchenService } from './kitchen.service';

interface AuthenticatedRequest extends Request {
  user?: { id: string; tenantId: string };
}

@Controller('kitchen')
@UseGuards(JwtAuthGuard, TenantGuard)
export class KitchenController {
  constructor(private readonly kitchenService: KitchenService) {}

  @Get('orders')
  getKitchenOrders(
    @TenantId() tenantId: string,
    @Query() query: KitchenOrdersQueryDto,
  ) {
    return this.kitchenService.getKitchenOrders(tenantId, query);
  }

  @Get('orders/:id')
  getKitchenOrder(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
  ) {
    return this.kitchenService.getKitchenOrder(id, tenantId);
  }

  @Get('statistics')
  getKitchenStatistics(@TenantId() tenantId: string) {
    return this.kitchenService.getKitchenStatistics(tenantId);
  }

  @Patch('orders/:orderId/items/batch-status')
  batchUpdateItemStatus(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @TenantId() tenantId: string,
    @Body() dto: BatchUpdateItemStatusDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.kitchenService.batchUpdateItemStatus(
      orderId,
      dto.itemIds,
      tenantId,
      dto.status,
      req.user?.id,
    );
  }

  @Patch('orders/:orderId/items/:itemId/status')
  updateItemStatus(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @TenantId() tenantId: string,
    @Body() dto: UpdateItemStatusDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.kitchenService.updateItemStatus(
      orderId,
      itemId,
      tenantId,
      dto,
      req.user?.id,
    );
  }
}
