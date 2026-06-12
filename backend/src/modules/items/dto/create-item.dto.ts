import {
  IsString,
  IsOptional,
  IsNumber,
  IsPositive,
  IsBoolean,
  IsInt,
  Min,
} from 'class-validator';

export class CreateItemDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNumber()
  @IsPositive()
  length: number;

  @IsNumber()
  @IsPositive()
  width: number;

  @IsNumber()
  @IsPositive()
  height: number;

  @IsNumber()
  @IsPositive()
  weight: number;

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
