import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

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
}
