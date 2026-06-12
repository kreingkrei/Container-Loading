import { IsString, IsOptional, IsEnum } from 'class-validator';

export class UpdateShipmentDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  containerId?: string;

  @IsOptional()
  @IsEnum(['DRAFT', 'OPTIMIZED', 'CONFIRMED', 'SHIPPED'])
  status?: string;
}
