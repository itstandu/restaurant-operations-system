import { IsBoolean, IsInt, IsObject, IsOptional, Min } from 'class-validator';

export class UpdateCategoryDto {
  @IsOptional()
  @IsObject()
  name?: Record<string, string>;

  @IsInt()
  @IsOptional()
  @Min(0)
  displayOrder?: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
