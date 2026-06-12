import { IsString, IsOptional, IsInt, Min } from 'class-validator';

export class AddContainerToShipmentDto {
  @IsString()
  containerId: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
