import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { QRCodeService } from './qr-code.service';

@ApiTags('QR Codes (Public)')
@Controller('qr')
export class PublicQRCodeController {
  constructor(private readonly qrCodeService: QRCodeService) {}

  @Get(':code')
  @ApiOperation({ summary: 'Resolve QR code' })
  resolveCode(@Param('code') code: string) {
    return this.qrCodeService.resolveCode(code);
  }
}
