import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import dayjs from 'dayjs';

import { OrderStatus } from '../../generated/prisma/client';

export class OrderPaginationQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number = 10;

  @IsString()
  @IsOptional()
  search?: string;

  @IsEnum(OrderStatus)
  @IsOptional()
  status?: OrderStatus;

  @IsUUID()
  @IsOptional()
  tableId?: string;

  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value ? dayjs(value).toDate() : undefined))
  startDate?: string;

  @IsString()
  @IsOptional()
  @Transform(({ value }) => (value ? dayjs(value).toDate() : undefined))
  endDate?: string;
}
