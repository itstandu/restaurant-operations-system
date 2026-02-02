import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma';

import { PublicQRCodeController } from './public-qr-code.controller';
import { QRCodeController } from './qr-code.controller';
import { QRCodeService } from './qr-code.service';

@Module({
  imports: [PrismaModule],
  controllers: [QRCodeController, PublicQRCodeController],
  providers: [QRCodeService],
  exports: [QRCodeService],
})
export class QRCodeModule {}
