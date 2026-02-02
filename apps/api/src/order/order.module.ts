import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma';

import { OrderController } from './order.controller';
import { OrderService } from './order.service';
import { OrderStateMachineService } from './order-state-machine.service';

@Module({
  imports: [PrismaModule],
  controllers: [OrderController],
  providers: [OrderService, OrderStateMachineService],
  exports: [OrderService, OrderStateMachineService],
})
export class OrderModule {}
