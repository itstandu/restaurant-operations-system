import { Controller, Get, Header, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import PDFDocument from 'pdfkit';

import { TenantId } from '../auth/decorators/tenant-id.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';

import { ReportQueryDto } from './dto';
import { ReportsService } from './reports.service';

@ApiTags('Reports Export')
@ApiBearerAuth()
@Controller('reports/export')
@UseGuards(JwtAuthGuard, TenantGuard)
export class ReportsExportController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('sales/csv')
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename=sales-report.csv')
  @ApiOperation({ summary: 'Export sales report as CSV' })
  async exportSalesCSV(
    @TenantId() tenantId: string,
    @Query() query: ReportQueryDto,
    @Res() res: Response,
  ) {
    const report = await this.reportsService.getSalesReport(tenantId, query);

    const csv = this.convertSalesReportToCSV(report);

    res.send(csv);
  }

  @Get('sales/pdf')
  @Header('Content-Type', 'application/pdf')
  @Header('Content-Disposition', 'attachment; filename=sales-report.pdf')
  @ApiOperation({ summary: 'Export sales report as PDF' })
  async exportSalesPDF(
    @TenantId() tenantId: string,
    @Query() query: ReportQueryDto,
    @Res() res: Response,
  ) {
    const report = await this.reportsService.getSalesReport(tenantId, query);

    const doc = new PDFDocument({ margin: 50 });
    doc.pipe(res);

    doc.fontSize(18).text('Sales Report', { continued: false });
    doc.fontSize(10).text(`Period: ${report.period}`);
    doc.text(
      `Date range: ${new Date(report.startDate).toLocaleDateString()} - ${new Date(report.endDate).toLocaleDateString()}`,
    );
    doc.moveDown();

    doc.text(`Total Orders: ${report.totalOrders}`);
    doc.text(`Total Revenue: ${report.totalRevenue.toFixed(2)}`);
    doc.text(`Total Tax: ${report.totalTax.toFixed(2)}`);
    doc.text(`Total Subtotal: ${report.totalSubtotal.toFixed(2)}`);
    doc.text(`Average Order Value: ${report.averageOrderValue.toFixed(2)}`);
    doc.moveDown();

    doc.text('Payment method breakdown:');
    for (const [method, amount] of Object.entries(
      report.paymentMethodBreakdown,
    )) {
      doc.text(`  ${method}: ${amount.toFixed(2)}`);
    }

    doc.end();
  }

  @Get('analytics/csv')
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename=analytics-report.csv')
  @ApiOperation({ summary: 'Export analytics report as CSV' })
  async exportAnalyticsCSV(
    @TenantId() tenantId: string,
    @Query() query: ReportQueryDto,
    @Res() res: Response,
  ) {
    const report = await this.reportsService.getOrderAnalytics(tenantId, query);

    const csv = this.convertAnalyticsReportToCSV(report);

    res.send(csv);
  }

  @Get('analytics/pdf')
  @Header('Content-Type', 'application/pdf')
  @Header('Content-Disposition', 'attachment; filename=analytics-report.pdf')
  @ApiOperation({ summary: 'Export analytics report as PDF' })
  async exportAnalyticsPDF(
    @TenantId() tenantId: string,
    @Query() query: ReportQueryDto,
    @Res() res: Response,
  ) {
    const report = await this.reportsService.getOrderAnalytics(tenantId, query);

    const doc = new PDFDocument({ margin: 50 });
    doc.pipe(res);

    doc.fontSize(18).text('Order Analytics Report', { continued: false });
    doc.fontSize(10).text(`Period: ${report.period}`);
    doc.text(
      `Date range: ${new Date(report.startDate).toLocaleDateString()} - ${new Date(report.endDate).toLocaleDateString()}`,
    );
    doc.moveDown();

    doc.text('Status breakdown:');
    for (const [status, count] of Object.entries(report.statusBreakdown)) {
      doc.text(`  ${status}: ${count}`);
    }
    doc.moveDown();

    doc.text('Top selling items:');
    for (const item of report.topSellingItems) {
      doc.text(
        `  ${item.menuItemName}: qty ${item.totalQuantity}, revenue ${item.totalRevenue.toFixed(2)}`,
      );
    }
    doc.moveDown();

    doc.text('Orders by hour:');
    for (const row of report.ordersByHour) {
      doc.text(`  ${row.hour}:00 - ${row.count}`);
    }

    doc.end();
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
