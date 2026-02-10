import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma';
import { RedisModule } from '../redis/redis.module';
import { WebSocketModule } from '../websocket';

import { MonitoringController } from './monitoring.controller';
import { MonitoringService } from './monitoring.service';

@Module({
  imports: [PrismaModule, RedisModule, WebSocketModule],
  controllers: [MonitoringController],
  providers: [MonitoringService],
  exports: [MonitoringService],
})
export class MonitoringModule {}
