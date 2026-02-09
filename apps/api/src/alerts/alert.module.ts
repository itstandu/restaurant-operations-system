import { Module } from '@nestjs/common';

import { MetricsModule } from '../metrics';

import { AlertController } from './alert.controller';
import { AlertService } from './alert.service';

@Module({
  imports: [MetricsModule],
  controllers: [AlertController],
  providers: [AlertService],
  exports: [AlertService],
})
export class AlertModule {}
