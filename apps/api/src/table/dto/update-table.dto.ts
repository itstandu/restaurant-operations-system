import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateTableDto {
  @IsString()
  @IsOptional()
  @MaxLength(50)
  number?: string;

  @IsInt()
  @IsOptional()
  @Min(1)
  capacity?: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
