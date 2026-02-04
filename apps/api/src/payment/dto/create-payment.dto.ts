import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';

import { PaymentMethod } from '../../generated/prisma/client';

export class CreatePaymentDto {
  @IsString()
  orderId!: string;

  @IsEnum(PaymentMethod)
  method!: PaymentMethod;

  @IsNumber()
  @Min(0.01)
  amount!: number;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  meta?: Record<string, unknown>;
}
