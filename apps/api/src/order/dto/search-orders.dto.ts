import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';

import { OrderStatus } from '../../generated/prisma/client';

export class SearchOrdersDto {
  @IsOptional()
  @IsString()
  search?: string; // Search by order number, customer name

  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @IsOptional()
  @IsString()
  tableId?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsString()
  scheduledStartDate?: string;

  @IsOptional()
  @IsString()
  scheduledEndDate?: string;

  @IsOptional()
  @IsString()
  sortBy?: string; // createdAt, total, scheduledFor

  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc';
}
