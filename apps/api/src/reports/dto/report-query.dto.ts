import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsOptional } from 'class-validator';

export enum ReportPeriod {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  CUSTOM = 'custom',
}

export class ReportQueryDto {
  @IsOptional()
  @IsEnum(ReportPeriod)
  period?: ReportPeriod = ReportPeriod.DAILY;

  @IsOptional()
  @IsDateString()
  @Type(() => Date)
  startDate?: string;

  @IsOptional()
  @IsDateString()
  @Type(() => Date)
  endDate?: string;
}
