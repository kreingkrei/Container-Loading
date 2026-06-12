import { IsString, IsNotEmpty } from 'class-validator';

export class CompareSnapshotsDto {
  @IsString()
  @IsNotEmpty()
  snapshotAId: string;

  @IsString()
  @IsNotEmpty()
  snapshotBId: string;
}
