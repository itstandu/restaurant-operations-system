import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ModifyOrderDto {
  @IsString()
  @IsOptional()
  @MaxLength(200)
  customerName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  note?: string;
}
