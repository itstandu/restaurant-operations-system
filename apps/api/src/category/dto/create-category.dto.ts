import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateCategoryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @IsInt()
  @IsOptional()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  tenantId?: string; // Set by controller from TenantGuard
}
