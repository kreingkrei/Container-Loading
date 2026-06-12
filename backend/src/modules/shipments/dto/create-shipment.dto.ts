import { IsString, IsOptional } from 'class-validator';

export class CreateShipmentDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  containerId: string;

  @IsOptional()
  @IsString()
  userId?: string;
}
