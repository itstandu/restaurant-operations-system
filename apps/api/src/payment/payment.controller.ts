import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';

import { TenantId } from '../auth/decorators/tenant-id.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';

import { CreatePaymentDto, PaymentPaginationQueryDto } from './dto';
import { PaymentService } from './payment.service';

interface AuthenticatedRequest extends Request {
  user?: { id: string; tenantId: string };
}

@Controller('payments')
@UseGuards(JwtAuthGuard, TenantGuard)
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @TenantId() tenantId: string,
    @Body() dto: CreatePaymentDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.paymentService.createManualPayment(tenantId, dto, req.user?.id);
  }

  @Get()
  findAll(
    @TenantId() tenantId: string,
    @Query() query: PaymentPaginationQueryDto,
  ) {
    return this.paymentService.findAll(tenantId, query);
  }

  @Get('summary')
  getDailySummary(@TenantId() tenantId: string, @Query('date') date?: string) {
    return this.paymentService.getDailySummary(tenantId, date);
  }

  @Get('orders/:orderId')
  getByOrder(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @TenantId() tenantId: string,
  ) {
    return this.paymentService.getPaymentsByOrder(orderId, tenantId);
  }
}
