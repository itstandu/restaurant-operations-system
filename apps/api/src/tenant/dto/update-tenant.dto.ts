import { IsBoolean, IsObject, IsOptional } from 'class-validator';

export class UpdateTenantDto {
  @IsOptional()
  @IsObject()
  name?: Record<string, string>;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsObject()
  @IsOptional()
  settings?: Record<string, unknown>;
}
