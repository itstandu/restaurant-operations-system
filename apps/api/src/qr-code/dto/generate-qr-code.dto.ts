import { Type } from 'class-transformer';
import { IsOptional } from 'class-validator';

export class GenerateQRCodeDto {
  @Type(() => Date)
  @IsOptional()
  expiresAt?: Date;
}
