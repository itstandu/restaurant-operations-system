import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantId } from '../auth/decorators/tenant-id.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';

import { ReportQueryDto } from './dto';
import { ReportsService } from './reports.service';

@ApiTags('Reports')
@ApiBearerAuth()
@Controller('reports')
@UseGuards(JwtAuthGuard, TenantGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('sales')
  @ApiOperation({ summary: 'Get sales report' })
  getSalesReport(@TenantId() tenantId: string, @Query() query: ReportQueryDto) {
    return this.reportsService.getSalesReport(tenantId, query);
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Get order analytics' })
  getOrderAnalytics(
    @TenantId() tenantId: string,
    @Query() query: ReportQueryDto,
  ) {
    return this.reportsService.getOrderAnalytics(tenantId, query);
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Get dashboard summary' })
  getDashboardSummary(@TenantId() tenantId: string) {
    return this.reportsService.getDashboardSummary(tenantId);
  }
}
