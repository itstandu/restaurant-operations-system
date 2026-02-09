import { Controller, Get, Header, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import PDFDocument from 'pdfkit';

import { TenantId } from '../auth/decorators/tenant-id.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';

import { AuditLogService } from './audit-log.service';
import { AuditLogQueryDto } from './dto';

@ApiTags('Audit Logs')
@ApiBearerAuth()
@Controller('audit-logs')
@UseGuards(JwtAuthGuard, TenantGuard)
export class AuditLogController {
  constructor(private readonly auditLogService: AuditLogService) {}

  @Get()
  @ApiOperation({ summary: 'List audit logs with filters and pagination' })
  findAll(@TenantId() tenantId: string, @Query() query: AuditLogQueryDto) {
    return this.auditLogService.findAll(tenantId, query);
  }

  @Get('actions')
  @ApiOperation({ summary: 'Get distinct audit log actions' })
  getActions(@TenantId() tenantId: string) {
    return this.auditLogService.getDistinctActions(tenantId);
  }

  @Get('resources')
  @ApiOperation({ summary: 'Get distinct audit log resources' })
  getResources(@TenantId() tenantId: string) {
    return this.auditLogService.getDistinctResources(tenantId);
  }

  @Get('export/csv')
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename=audit-logs.csv')
  @ApiOperation({ summary: 'Export audit logs as CSV' })
  async exportCSV(
    @TenantId() tenantId: string,
    @Query() query: Omit<AuditLogQueryDto, 'page' | 'limit'>,
    @Res() res: Response,
  ) {
    const logs = await this.auditLogService.findAllForExport(tenantId, query);
    const csv = this.convertToCSV(logs);
    res.send(csv);
  }

  @Get('export/pdf')
  @Header('Content-Type', 'application/pdf')
  @Header('Content-Disposition', 'attachment; filename=audit-logs.pdf')
  @ApiOperation({ summary: 'Export audit logs as PDF' })
  async exportPDF(
    @TenantId() tenantId: string,
    @Query() query: Omit<AuditLogQueryDto, 'page' | 'limit'>,
    @Res() res: Response,
  ) {
    const logs = await this.auditLogService.findAllForExport(tenantId, query);
    const doc = new PDFDocument({ margin: 50 });
    doc.pipe(res);

    doc.fontSize(18).text('Audit Logs Report', { continued: false });
    doc.fontSize(10);
    if (query.startDate || query.endDate) {
      doc.text(
        `Date range: ${query.startDate ? new Date(query.startDate).toLocaleDateString() : 'N/A'} - ${query.endDate ? new Date(query.endDate).toLocaleDateString() : 'N/A'}`,
      );
    }
    if (query.action) {
      doc.text(`Action filter: ${query.action}`);
    }
    if (query.resource) {
      doc.text(`Resource filter: ${query.resource}`);
    }
    doc.text(`Total entries: ${logs.length}`);
    doc.moveDown();

    doc.fontSize(12).text('Log Entries', { continued: false });
    doc.fontSize(10);

    logs.slice(0, 100).forEach((log, index) => {
      if (index > 0) doc.moveDown(0.5);
      doc.text(`Entry ${index + 1}:`, { underline: true });
      doc.text(`  Time: ${new Date(log.createdAt).toLocaleString()}`);
      doc.text(`  Action: ${log.action}`);
      doc.text(`  Resource: ${log.resource}`);
      if (log.resourceId) {
        doc.text(`  Resource ID: ${log.resourceId}`);
      }
      if (log.userId) {
        doc.text(`  User ID: ${log.userId}`);
      }
      if (log.ipAddress) {
        doc.text(`  IP Address: ${log.ipAddress}`);
      }
      if (log.oldData || log.newData) {
        doc.text('  Changes:', { continued: false });
        if (log.oldData) {
          doc.text(`    Old: ${JSON.stringify(log.oldData)}`, { indent: 20 });
        }
        if (log.newData) {
          doc.text(`    New: ${JSON.stringify(log.newData)}`, { indent: 20 });
        }
      }
    });

    if (logs.length > 100) {
      doc.moveDown();
      doc
        .fontSize(10)
        .text(`... and ${logs.length - 100} more entries (truncated for PDF)`);
    }

    doc.end();
  }

  private convertToCSV(
    logs: Awaited<ReturnType<AuditLogService['findAllForExport']>>,
  ): string {
    const lines: string[] = [];

    lines.push('Audit Logs Export');
    lines.push(`Total Entries,${logs.length}`);
    lines.push(`Export Date,${new Date().toISOString()}`);
    lines.push('');
    lines.push(
      'Time,Action,Resource,Resource ID,User ID,IP Address,Old Data,New Data',
    );

    logs.forEach((log) => {
      const time = new Date(log.createdAt).toISOString();
      const action = log.action;
      const resource = log.resource;
      const resourceId = log.resourceId || '';
      const userId = log.userId || '';
      const ipAddress = log.ipAddress || '';
      const oldData = log.oldData
        ? JSON.stringify(log.oldData).replace(/"/g, '""')
        : '';
      const newData = log.newData
        ? JSON.stringify(log.newData).replace(/"/g, '""')
        : '';

      lines.push(
        `"${time}","${action}","${resource}","${resourceId}","${userId}","${ipAddress}","${oldData}","${newData}"`,
      );
    });

    return lines.join('\n');
  }
}
