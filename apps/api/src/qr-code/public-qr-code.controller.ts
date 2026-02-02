import { Controller, Get, Param, UseGuards } from '@nestjs/common';

import { QRCodeService } from './qr-code.service';

@Controller('qr')
export class PublicQRCodeController {
  constructor(private readonly qrCodeService: QRCodeService) {}

  @Get(':code')
  resolveCode(@Param('code') code: string) {
    return this.qrCodeService.resolveCode(code);
  }
}
