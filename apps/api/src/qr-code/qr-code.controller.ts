import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';

import { TenantId } from '../auth/decorators/tenant-id.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';

import { GenerateQRCodeDto } from './dto';
import { QRCodeService } from './qr-code.service';

@Controller('tables/:tableId/qr-code')
@UseGuards(JwtAuthGuard, TenantGuard)
export class QRCodeController {
  constructor(private readonly qrCodeService: QRCodeService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  generate(
    @Param('tableId', ParseUUIDPipe) tableId: string,
    @TenantId() tenantId: string,
    @Body() dto?: GenerateQRCodeDto,
  ) {
    return this.qrCodeService.generateForTable(tableId, tenantId, dto);
  }

  @Get()
  getByTable(
    @Param('tableId', ParseUUIDPipe) tableId: string,
    @TenantId() tenantId: string,
  ) {
    return this.qrCodeService.getByTable(tableId, tenantId);
  }

  @Post('regenerate')
  regenerate(
    @Param('tableId', ParseUUIDPipe) tableId: string,
    @TenantId() tenantId: string,
    @Body() dto?: GenerateQRCodeDto,
  ) {
    return this.qrCodeService.regenerateForTable(tableId, tenantId, dto);
  }
}
