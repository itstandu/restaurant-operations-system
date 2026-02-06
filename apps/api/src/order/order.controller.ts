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
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';

import { TenantId } from '../auth/decorators/tenant-id.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';

import {
  AddOrderItemDto,
  CancelOrderDto,
  CreateOrderDto,
  ModifyOrderDto,
  OrderPaginationQueryDto,
  SearchOrdersDto,
  UpdateOrderDto,
  UpdateOrderItemDto,
} from './dto';
import { OrderService } from './order.service';
import { OrderStateMachineService } from './order-state-machine.service';

interface AuthenticatedRequest extends Request {
  user?: { id: string; tenantId: string };
}

@Controller('orders')
@UseGuards(JwtAuthGuard, TenantGuard)
export class OrderController {
  constructor(
    private readonly orderService: OrderService,
    private readonly orderStateMachineService: OrderStateMachineService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@TenantId() tenantId: string, @Body() dto: CreateOrderDto) {
    return this.orderService.create({ ...dto, tenantId });
  }

  @Get()
  findAll(
    @TenantId() tenantId: string,
    @Query() query: OrderPaginationQueryDto,
  ) {
    return this.orderService.findAll(tenantId, query);
  }

  @Get('history')
  findHistory(
    @TenantId() tenantId: string,
    @Query() query: OrderPaginationQueryDto,
  ) {
    return this.orderService.findHistory(tenantId, query);
  }

  @Get('statistics')
  getStatistics(@TenantId() tenantId: string) {
    return this.orderService.getStatistics(tenantId);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
  ) {
    return this.orderService.findOne(id, tenantId);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
    @Body() dto: UpdateOrderDto,
  ) {
    return this.orderService.update(id, tenantId, dto);
  }

  @Patch(':id/confirm')
  confirmOrder(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.orderStateMachineService.confirmOrder(
      id,
      tenantId,
      req.user?.id,
    );
  }

  @Patch(':id/cancel')
  cancelOrder(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
    @Body() dto: CancelOrderDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.orderStateMachineService.cancelOrder(
      id,
      tenantId,
      dto,
      req.user?.id,
    );
  }

  @Patch(':id/start-preparing')
  startPreparing(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.orderStateMachineService.startPreparing(
      id,
      tenantId,
      req.user?.id,
    );
  }

  @Patch(':id/mark-ready')
  markReady(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.orderStateMachineService.markReady(id, tenantId, req.user?.id);
  }

  @Patch(':id/complete')
  completeOrder(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.orderStateMachineService.completeOrder(
      id,
      tenantId,
      req.user?.id,
    );
  }

  @Patch(':id/mark-paid')
  markPaid(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.orderStateMachineService.markPaid(id, tenantId, req.user?.id);
  }

  @Get(':id/history')
  getOrderHistory(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
  ) {
    return this.orderStateMachineService.getOrderHistory(id, tenantId);
  }

  @Get(':id/available-transitions')
  getAvailableTransitions(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
  ) {
    return this.orderStateMachineService.getOrderAvailableTransitions(
      id,
      tenantId,
    );
  }

  @Post(':id/items')
  @HttpCode(HttpStatus.CREATED)
  addItem(
    @Param('id', ParseUUIDPipe) orderId: string,
    @TenantId() tenantId: string,
    @Body() dto: AddOrderItemDto,
  ) {
    return this.orderService.addItem(orderId, tenantId, dto);
  }

  @Patch(':orderId/items/:itemId')
  updateItem(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @TenantId() tenantId: string,
    @Body() dto: UpdateOrderItemDto,
  ) {
    return this.orderService.updateItem(orderId, itemId, tenantId, dto);
  }

  @Delete(':orderId/items/:itemId')
  @HttpCode(HttpStatus.OK)
  removeItem(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @TenantId() tenantId: string,
  ) {
    return this.orderService.removeItem(orderId, itemId, tenantId);
  }

  @Post('search')
  @HttpCode(HttpStatus.OK)
  searchOrders(@TenantId() tenantId: string, @Body() dto: SearchOrdersDto) {
    return this.orderService.searchOrders(tenantId, dto);
  }

  @Patch(':id/modify')
  modifyOrder(
    @Param('id', ParseUUIDPipe) id: string,
    @TenantId() tenantId: string,
    @Body() dto: ModifyOrderDto,
  ) {
    return this.orderService.modifyOrder(tenantId, id, dto);
  }
}
