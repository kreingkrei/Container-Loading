import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class CreateSnapshotDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  snapshotName: string;
}
