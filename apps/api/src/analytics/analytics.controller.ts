import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantId } from '../auth/decorators/tenant-id.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';

import { AnalyticsService } from './analytics.service';
import { AnalyticsQueryDto } from './dto';

@ApiTags('Analytics')
@ApiBearerAuth()
@Controller('analytics')
@UseGuards(JwtAuthGuard, TenantGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('revenue-trend')
  @ApiOperation({ summary: 'Get revenue trend over time' })
  getRevenueTrend(
    @TenantId() tenantId: string,
    @Query() query: AnalyticsQueryDto,
  ) {
    return this.analyticsService.getRevenueTrend(tenantId, query);
  }

  @Get('revenue-by-category')
  @ApiOperation({ summary: 'Get revenue breakdown by category' })
  getRevenueByCategory(
    @TenantId() tenantId: string,
    @Query() query: AnalyticsQueryDto,
  ) {
    return this.analyticsService.getRevenueByCategory(tenantId, query);
  }

  @Get('peak-hours')
  @ApiOperation({ summary: 'Get peak hours heatmap data' })
  getPeakHours(
    @TenantId() tenantId: string,
    @Query() query: AnalyticsQueryDto,
  ) {
    return this.analyticsService.getPeakHours(tenantId, query);
  }

  @Get('revenue-comparison')
  @ApiOperation({ summary: 'Compare current vs previous period revenue' })
  getRevenueComparison(
    @TenantId() tenantId: string,
    @Query() query: AnalyticsQueryDto,
  ) {
    return this.analyticsService.getRevenueComparison(tenantId, query);
  }

  @Get('customers')
  @ApiOperation({ summary: 'Get customer analytics and top customers' })
  getCustomerAnalytics(
    @TenantId() tenantId: string,
    @Query() query: AnalyticsQueryDto,
  ) {
    return this.analyticsService.getCustomerAnalytics(tenantId, query);
  }

  @Get('staff-performance')
  @ApiOperation({ summary: 'Get staff performance metrics' })
  getStaffPerformance(
    @TenantId() tenantId: string,
    @Query() query: AnalyticsQueryDto,
  ) {
    return this.analyticsService.getStaffPerformance(tenantId, query);
  }

  @Get('demand-forecast')
  @ApiOperation({ summary: 'Get demand forecast for next 7 days' })
  getDemandForecast(@TenantId() tenantId: string) {
    return this.analyticsService.getDemandForecast(tenantId);
  }

  @Get('table-utilization')
  @ApiOperation({ summary: 'Get table utilization analytics' })
  getTableUtilization(
    @TenantId() tenantId: string,
    @Query() query: AnalyticsQueryDto,
  ) {
    return this.analyticsService.getTableUtilization(tenantId, query);
  }
}
