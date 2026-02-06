import { Type } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

class OrderItemDto {
  @IsString()
  @IsNotEmpty()
  menuItemId: string;

  @IsNumber()
  @Min(1)
  quantity: number;

  @IsNumber()
  @Min(0)
  unitPrice: number;
}

export class ApplyPromotionDto {
  @IsString()
  @IsNotEmpty()
  code: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @IsNumber()
  @Min(0)
  subtotal: number;

  @IsString()
  @IsOptional()
  orderId?: string; // Optional, for tracking usage
}

export class PromotionResultDto {
  valid: boolean;
  discountAmount: number;
  message?: string;
  promotion?: {
    id: string;
    code: string;
    name: any;
    discountType: string;
  };
}
