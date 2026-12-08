import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateSpliceDto } from './create-splice.dto';

// Core dan closure tidak bisa diubah. Kalau salah sambung, hapus lalu buat ulang.
export class UpdateSpliceDto extends PartialType(
  OmitType(CreateSpliceDto, ['closureId', 'coreAId', 'coreBId'] as const),
) {}
