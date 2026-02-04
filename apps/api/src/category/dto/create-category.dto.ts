import { IsInt, IsNotEmpty, IsObject, IsOptional, Min } from 'class-validator';

export class CreateCategoryDto {
  @IsObject()
  @IsNotEmpty()
  name: Record<string, string>;

  @IsInt()
  @IsOptional()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  tenantId?: string;
}
