import {
  IsString,
  IsOptional,
  IsNumber,
  IsPositive,
  IsBoolean,
  IsInt,
  Min,
} from 'class-validator';

export class UpdateItemDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  length?: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  width?: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  height?: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  weight?: number;

  @IsOptional()
  @IsString()
  color?: string;

  @IsOptional()
  @IsBoolean()
  canRotate?: boolean;

  @IsOptional()
  @IsBoolean()
  canStack?: boolean;

  // Phase 4 constraint fields
  @IsOptional()
  @IsBoolean()
  fragile?: boolean;

  @IsOptional()
  @IsBoolean()
  heavy?: boolean;

  @IsOptional()
  @IsBoolean()
  keepUpright?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  stackLimit?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  priority?: number;
}
