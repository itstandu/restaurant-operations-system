import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

import { MonitoringService } from './monitoring.service';

@ApiTags('Monitoring')
@ApiBearerAuth()
@Controller('monitoring')
@UseGuards(JwtAuthGuard)
export class MonitoringController {
  constructor(private readonly monitoringService: MonitoringService) {}

  @Get('system-status')
  @ApiOperation({ summary: 'Get system status (API, DB, memory)' })
  getSystemStatus() {
    return this.monitoringService.getSystemStatus();
  }

  @Get('api-metrics')
  @ApiOperation({ summary: 'Get API request metrics and time series' })
  getApiMetrics() {
    return this.monitoringService.getApiMetrics();
  }

  @Get('active-users')
  @ApiOperation({ summary: 'Get active users count' })
  getActiveUsers() {
    return this.monitoringService.getActiveUsers();
  }
}
