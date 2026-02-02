import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateTableDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  number: string;

  @IsInt()
  @IsNotEmpty()
  @Min(1)
  capacity: number;

  @IsOptional()
  tenantId?: string; // Set by controller from TenantGuard
}
