import { Controller, Get, Header, Query, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';

import { TenantId } from '../auth/decorators/tenant-id.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';

import { ReportQueryDto } from './dto';
import { ReportsService } from './reports.service';

@Controller('reports/export')
@UseGuards(JwtAuthGuard, TenantGuard)
export class ReportsExportController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('sales/csv')
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename=sales-report.csv')
  async exportSalesCSV(
    @TenantId() tenantId: string,
    @Query() query: ReportQueryDto,
    @Res() res: Response,
  ) {
    const report = await this.reportsService.getSalesReport(tenantId, query);

    const csv = this.convertSalesReportToCSV(report);

    res.send(csv);
  }

  @Get('analytics/csv')
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename=analytics-report.csv')
  async exportAnalyticsCSV(
    @TenantId() tenantId: string,
    @Query() query: ReportQueryDto,
    @Res() res: Response,
  ) {
    const report = await this.reportsService.getOrderAnalytics(tenantId, query);

    const csv = this.convertAnalyticsReportToCSV(report);

    res.send(csv);
  }

  private convertSalesReportToCSV(
    report: Awaited<ReturnType<ReportsService['getSalesReport']>>,
  ): string {
    const lines: string[] = [];

    lines.push('Sales Report');
    lines.push(`Period,${report.period}`);
    lines.push(`Start Date,${new Date(report.startDate).toLocaleDateString()}`);
    lines.push(`End Date,${new Date(report.endDate).toLocaleDateString()}`);
    lines.push('');
    lines.push('Metric,Value');
    lines.push(`Total Orders,${report.totalOrders}`);
    lines.push(`Total Revenue,${report.totalRevenue.toFixed(2)}`);
    lines.push(`Total Tax,${report.totalTax.toFixed(2)}`);
    lines.push(`Total Subtotal,${report.totalSubtotal.toFixed(2)}`);
    lines.push(`Average Order Value,${report.averageOrderValue.toFixed(2)}`);
    lines.push('');
    lines.push('Payment Method Breakdown');
    lines.push('Method,Amount');
    Object.entries(report.paymentMethodBreakdown).forEach(([method, amount]) =>
      lines.push(`${method},${amount.toFixed(2)}`),
    );

    return lines.join('\n');
  }

  private convertAnalyticsReportToCSV(
    report: Awaited<ReturnType<ReportsService['getOrderAnalytics']>>,
  ): string {
    const lines: string[] = [];

    lines.push('Order Analytics Report');
    lines.push(`Period,${report.period}`);
    lines.push(`Start Date,${new Date(report.startDate).toLocaleDateString()}`);
    lines.push(`End Date,${new Date(report.endDate).toLocaleDateString()}`);
    lines.push('');
    lines.push('Status Breakdown');
    lines.push('Status,Count');
    Object.entries(report.statusBreakdown).forEach(([status, count]) =>
      lines.push(`${status},${count}`),
    );
    lines.push('');
    lines.push('Top Selling Items');
    lines.push('Item Name,Quantity,Revenue');
    report.topSellingItems.forEach((item) =>
      lines.push(
        `"${item.menuItemName}",${item.totalQuantity},${item.totalRevenue.toFixed(2)}`,
      ),
    );
    lines.push('');
    lines.push('Orders by Hour');
    lines.push('Hour,Count');
    report.ordersByHour.forEach((item) =>
      lines.push(`${item.hour}:00,${item.count}`),
    );

    return lines.join('\n');
  }
}
