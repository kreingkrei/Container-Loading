import { IsString, IsNumber, IsPositive, Min, IsOptional, IsInt } from 'class-validator';

export class AddItemToShipmentDto {
  @IsString()
  itemId: string;

  @IsNumber()
  @Min(1)
  quantity: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  deliveryOrder?: number;
}
