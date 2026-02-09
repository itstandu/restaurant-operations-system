import { Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

import { AlertService } from './alert.service';

@ApiTags('Alerts')
@ApiBearerAuth()
@Controller('alerts')
@UseGuards(JwtAuthGuard)
export class AlertController {
  constructor(private readonly alertService: AlertService) {}

  @Get()
  @ApiOperation({ summary: 'Get all alerts' })
  getAllAlerts() {
    return {
      active: this.alertService.getActiveAlerts(),
      all: this.alertService.getAllAlerts(),
    };
  }

  @Get('active')
  @ApiOperation({ summary: 'Get active alerts only' })
  getActiveAlerts() {
    return this.alertService.getActiveAlerts();
  }

  @Get('rules')
  @ApiOperation({ summary: 'Get alert rules' })
  getRules() {
    return this.alertService.getRules();
  }

  @Patch(':id/resolve')
  @ApiOperation({ summary: 'Resolve an alert' })
  resolveAlert(@Param('id') id: string) {
    const resolved = this.alertService.resolveAlert(id);
    return { success: resolved };
  }

  @Post('check')
  @ApiOperation({ summary: 'Manually trigger alert check (for testing)' })
  async checkAlerts() {
    const metrics = {
      http_requests_total: 0.05,
      http_request_duration_seconds: 1.5,
      active_users: 5,
    };
    const newAlerts = await this.alertService.checkAlerts(metrics);
    return { newAlerts, activeAlerts: this.alertService.getActiveAlerts() };
  }
}
