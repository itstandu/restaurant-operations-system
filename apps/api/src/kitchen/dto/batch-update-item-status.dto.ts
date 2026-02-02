import { IsArray, IsEnum, IsUUID, ArrayMinSize } from 'class-validator';

import { OrderItemStatus } from '../../generated/prisma/client';

export class BatchUpdateItemStatusDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  itemIds: string[];

  @IsEnum(OrderItemStatus)
  status: OrderItemStatus;
}
