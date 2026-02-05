import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma';

import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { ReportsExportController } from './reports-export.controller';

@Module({
  imports: [PrismaModule],
  controllers: [ReportsController, ReportsExportController],
  providers: [ReportsService],
  exports: [ReportsService],
})
export class ReportsModule {}
