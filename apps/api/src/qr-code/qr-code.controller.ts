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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { TenantId } from '../auth/decorators/tenant-id.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';

import { GenerateQRCodeDto } from './dto';
import { QRCodeService } from './qr-code.service';

@ApiTags('QR Codes')
@ApiBearerAuth()
@Controller('tables/:tableId/qr-code')
@UseGuards(JwtAuthGuard, TenantGuard)
export class QRCodeController {
  constructor(private readonly qrCodeService: QRCodeService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Generate QR code for table' })
  generate(
    @Param('tableId', ParseUUIDPipe) tableId: string,
    @TenantId() tenantId: string,
    @Body() dto?: GenerateQRCodeDto,
  ) {
    return this.qrCodeService.generateForTable(tableId, tenantId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get QR code by table' })
  getByTable(
    @Param('tableId', ParseUUIDPipe) tableId: string,
    @TenantId() tenantId: string,
  ) {
    return this.qrCodeService.getByTable(tableId, tenantId);
  }

  @Post('regenerate')
  @ApiOperation({ summary: 'Regenerate QR code for table' })
  regenerate(
    @Param('tableId', ParseUUIDPipe) tableId: string,
    @TenantId() tenantId: string,
    @Body() dto?: GenerateQRCodeDto,
  ) {
    return this.qrCodeService.regenerateForTable(tableId, tenantId, dto);
  }
}
