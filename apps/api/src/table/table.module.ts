import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma';

import { TableController } from './table.controller';
import { TableService } from './table.service';

@Module({
  imports: [PrismaModule],
  controllers: [TableController],
  providers: [TableService],
  exports: [TableService],
})
export class TableModule {}
