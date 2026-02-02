import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

import { OrderItemStatus } from '../../generated/prisma/client';

export class UpdateItemStatusDto {
  @IsEnum(OrderItemStatus)
  status: OrderItemStatus;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  note?: string;
}
