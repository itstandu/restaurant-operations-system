import { IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class GenerateQRCodeDto {
  @Type(() => Date)
  @IsOptional()
  expiresAt?: Date;
}
