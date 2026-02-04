import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsUUID,
} from 'class-validator';

export class CreateRoleDto {
  @IsObject()
  @IsNotEmpty()
  name: Record<string, string>;

  @IsOptional()
  @IsObject()
  description?: Record<string, string>;

  @IsUUID()
  @IsOptional()
  tenantId?: string;

  @IsBoolean()
  @IsOptional()
  isSystemRole?: boolean;

  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  permissionIds?: string[];
}
