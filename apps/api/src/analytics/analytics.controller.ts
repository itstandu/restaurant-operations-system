import { Controller, Get, Header, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import dayjs from 'dayjs';
import { Response } from 'express';
import PDFDocument from 'pdfkit';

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

  @Get('export/csv')
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename=analytics-report.csv')
  @ApiOperation({ summary: 'Export comprehensive analytics report as CSV' })
  async exportCSV(
    @TenantId() tenantId: string,
    @Query() query: AnalyticsQueryDto,
    @Res() res: Response,
  ) {
    const [
      revenueTrend,
      revenueByCategory,
      peakHours,
      comparison,
      customers,
      staffPerformance,
      tableUtilization,
    ] = await Promise.all([
      this.analyticsService.getRevenueTrend(tenantId, query),
      this.analyticsService.getRevenueByCategory(tenantId, query),
      this.analyticsService.getPeakHours(tenantId, query),
      this.analyticsService.getRevenueComparison(tenantId, query),
      this.analyticsService.getCustomerAnalytics(tenantId, query),
      this.analyticsService.getStaffPerformance(tenantId, query),
      this.analyticsService.getTableUtilization(tenantId, query),
    ]);

    const csv = this.convertToCSV({
      revenueTrend,
      revenueByCategory,
      peakHours,
      comparison,
      customers,
      staffPerformance,
      tableUtilization,
      period: query.period || 'monthly',
    });

    res.send(csv);
  }

  @Get('export/pdf')
  @Header('Content-Type', 'application/pdf')
  @Header('Content-Disposition', 'attachment; filename=analytics-report.pdf')
  @ApiOperation({ summary: 'Export comprehensive analytics report as PDF' })
  async exportPDF(
    @TenantId() tenantId: string,
    @Query() query: AnalyticsQueryDto,
    @Res() res: Response,
  ) {
    const [
      revenueTrend,
      revenueByCategory,
      peakHours,
      comparison,
      customers,
      staffPerformance,
      tableUtilization,
    ] = await Promise.all([
      this.analyticsService.getRevenueTrend(tenantId, query),
      this.analyticsService.getRevenueByCategory(tenantId, query),
      this.analyticsService.getPeakHours(tenantId, query),
      this.analyticsService.getRevenueComparison(tenantId, query),
      this.analyticsService.getCustomerAnalytics(tenantId, query),
      this.analyticsService.getStaffPerformance(tenantId, query),
      this.analyticsService.getTableUtilization(tenantId, query),
    ]);

    const doc = new PDFDocument({ margin: 50 });
    doc.pipe(res);

    doc.fontSize(18).text('Analytics Report', { continued: false });
    doc.fontSize(10).text(`Period: ${query.period || 'monthly'}`);
    doc.moveDown();

    doc.fontSize(14).text('Revenue Summary', { continued: false });
    doc.fontSize(10);
    doc.text(`Total Revenue: ${comparison.current.totalRevenue.toFixed(2)}`);
    doc.text(`Total Orders: ${comparison.current.totalOrders}`);
    doc.text(
      `Average Order Value: ${comparison.current.avgOrderValue.toFixed(2)}`,
    );
    doc.text(
      `Revenue Change: ${comparison.revenueChange > 0 ? '+' : ''}${comparison.revenueChange.toFixed(2)}%`,
    );
    doc.text(
      `Order Change: ${comparison.orderChange > 0 ? '+' : ''}${comparison.orderChange.toFixed(2)}%`,
    );
    doc.moveDown();

    doc.fontSize(14).text('Revenue Trend', { continued: false });
    doc.fontSize(10);
    if (revenueTrend.length > 0) {
      doc.text(`  Total periods: ${revenueTrend.length}`);
      doc.text(
        `  Latest period revenue: ${revenueTrend[revenueTrend.length - 1]?.revenue.toFixed(2) || 0}`,
      );
      doc.text(
        `  Latest period orders: ${revenueTrend[revenueTrend.length - 1]?.orderCount || 0}`,
      );
    }
    doc.moveDown();

    doc.fontSize(14).text('Revenue by Category', { continued: false });
    doc.fontSize(10);
    revenueByCategory.slice(0, 10).forEach((cat) => {
      doc.text(
        `  ${cat.categoryName}: ${cat.revenue.toFixed(2)} (${cat.quantity} items)`,
      );
    });
    doc.moveDown();

    doc.fontSize(14).text('Peak Hours Summary', { continued: false });
    doc.fontSize(10);
    if (peakHours.length > 0) {
      const topPeakHours = peakHours
        .sort((a, b) => b.orderCount - a.orderCount)
        .slice(0, 5);
      topPeakHours.forEach((peak) => {
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        doc.text(
          `  ${dayNames[peak.dayOfWeek]} ${peak.hour}:00 - ${peak.orderCount} orders (${peak.revenue.toFixed(2)})`,
        );
      });
    }
    doc.moveDown();

    doc.fontSize(14).text('Top Customers', { continued: false });
    doc.fontSize(10);
    customers.topCustomers.slice(0, 10).forEach((customer) => {
      doc.text(
        `  ${customer.customerName}: ${customer.totalSpent.toFixed(2)} (${customer.orderCount} orders)`,
      );
    });
    doc.moveDown();

    doc.fontSize(14).text('Staff Performance', { continued: false });
    doc.fontSize(10);
    doc.text(
      `Average Prep Time: ${staffPerformance.kitchenMetrics.avgPrepTimeMinutes.toFixed(1)} minutes`,
    );
    doc.text(
      `Total Items Prepared: ${staffPerformance.kitchenMetrics.totalItemsPrepared}`,
    );
    doc.text(
      `Average Completion Time: ${staffPerformance.orderCompletion.avgCompletionMinutes.toFixed(1)} minutes`,
    );
    doc.moveDown();

    doc.fontSize(14).text('Top Staff by Revenue', { continued: false });
    doc.fontSize(10);
    staffPerformance.staff.slice(0, 10).forEach((staff) => {
      const name =
        [staff.firstName, staff.lastName].filter(Boolean).join(' ') ||
        staff.email;
      doc.text(
        `  ${name}: ${staff.totalCollected.toFixed(2)} (${staff.paymentCount} payments)`,
      );
    });
    doc.moveDown();

    doc.fontSize(14).text('Table Utilization', { continued: false });
    doc.fontSize(10);
    tableUtilization.slice(0, 10).forEach((table) => {
      doc.text(
        `  Table ${table.tableNumber}: ${table.totalRevenue.toFixed(2)} (${table.orderCount} orders)`,
      );
    });

    doc.end();
  }

  private convertToCSV(data: {
    revenueTrend: Awaited<ReturnType<AnalyticsService['getRevenueTrend']>>;
    revenueByCategory: Awaited<
      ReturnType<AnalyticsService['getRevenueByCategory']>
    >;
    peakHours: Awaited<ReturnType<AnalyticsService['getPeakHours']>>;
    comparison: Awaited<ReturnType<AnalyticsService['getRevenueComparison']>>;
    customers: Awaited<ReturnType<AnalyticsService['getCustomerAnalytics']>>;
    staffPerformance: Awaited<
      ReturnType<AnalyticsService['getStaffPerformance']>
    >;
    tableUtilization: Awaited<
      ReturnType<AnalyticsService['getTableUtilization']>
    >;
    period: string;
  }): string {
    const lines: string[] = [];

    lines.push('Analytics Report');
    lines.push(`Period,${data.period}`);
    lines.push('');

    lines.push('Revenue Summary');
    lines.push('Metric,Current,Previous,Change');
    lines.push(
      `Total Revenue,${data.comparison.current.totalRevenue.toFixed(2)},${data.comparison.previous.totalRevenue.toFixed(2)},${data.comparison.revenueChange.toFixed(2)}%`,
    );
    lines.push(
      `Total Orders,${data.comparison.current.totalOrders},${data.comparison.previous.totalOrders},${data.comparison.orderChange.toFixed(2)}%`,
    );
    lines.push(
      `Avg Order Value,${data.comparison.current.avgOrderValue.toFixed(2)},${data.comparison.previous.avgOrderValue.toFixed(2)},-`,
    );
    lines.push('');

    lines.push('Revenue Trend');
    lines.push('Period,Revenue,Order Count');
    data.revenueTrend.forEach((item) => {
      lines.push(
        `${dayjs(item.period).format('L')},${item.revenue.toFixed(2)},${item.orderCount}`,
      );
    });
    lines.push('');

    lines.push('Revenue by Category');
    lines.push('Category,Revenue,Quantity');
    data.revenueByCategory.forEach((cat) => {
      lines.push(
        `"${cat.categoryName}",${cat.revenue.toFixed(2)},${cat.quantity}`,
      );
    });
    lines.push('');

    lines.push('Top Customers');
    lines.push('Customer Name,Order Count,Total Spent');
    data.customers.topCustomers.forEach((customer) => {
      lines.push(
        `"${customer.customerName}",${customer.orderCount},${customer.totalSpent.toFixed(2)}`,
      );
    });
    lines.push('');

    lines.push('Staff Performance');
    lines.push('Metric,Value');
    lines.push(
      `Avg Prep Time (minutes),${data.staffPerformance.kitchenMetrics.avgPrepTimeMinutes.toFixed(1)}`,
    );
    lines.push(
      `Total Items Prepared,${data.staffPerformance.kitchenMetrics.totalItemsPrepared}`,
    );
    lines.push(
      `Avg Completion Time (minutes),${data.staffPerformance.orderCompletion.avgCompletionMinutes.toFixed(1)}`,
    );
    lines.push('');

    lines.push('Top Staff by Revenue');
    lines.push('Staff,Payment Count,Total Collected');
    data.staffPerformance.staff.forEach((staff) => {
      const name =
        [staff.firstName, staff.lastName].filter(Boolean).join(' ') ||
        staff.email;
      lines.push(
        `"${name}",${staff.paymentCount},${staff.totalCollected.toFixed(2)}`,
      );
    });
    lines.push('');

    lines.push('Table Utilization');
    lines.push('Table Number,Order Count,Total Revenue');
    data.tableUtilization.forEach((table) => {
      lines.push(
        `${table.tableNumber},${table.orderCount},${table.totalRevenue.toFixed(2)}`,
      );
    });

    return lines.join('\n');
  }
}
