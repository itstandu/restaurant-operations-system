import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

import { DiscountType } from '../../generated/prisma/client';

class MultiLanguageDto {
  @IsString()
  @IsNotEmpty()
  vi: string;

  @IsString()
  @IsNotEmpty()
  en: string;
}

export class CreatePromotionDto {
  @IsString()
  @IsNotEmpty()
  code: string;

  @IsObject()
  @ValidateNested()
  @Type(() => MultiLanguageDto)
  name: MultiLanguageDto;

  @IsObject()
  @IsOptional()
  @ValidateNested()
  @Type(() => MultiLanguageDto)
  description?: MultiLanguageDto;

  @IsEnum(DiscountType)
  discountType: DiscountType;

  @IsNumber()
  @Min(0)
  discountValue: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  minOrderAmount?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  maxDiscountAmount?: number;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  applicableItems?: string[];

  @IsDateString()
  startDate: string;

  @IsDateString()
  endDate: string;

  @IsInt()
  @IsOptional()
  @Min(1)
  usageLimit?: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
