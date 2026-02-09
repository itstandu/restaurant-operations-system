import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma';
import { RedisModule } from '../redis/redis.module';

import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { ReportsExportController } from './reports-export.controller';

@Module({
  imports: [PrismaModule, RedisModule],
  controllers: [ReportsController, ReportsExportController],
  providers: [ReportsService],
  exports: [ReportsService],
})
export class ReportsModule {}
