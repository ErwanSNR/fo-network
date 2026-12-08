import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateCableDto } from './create-cable.dto';

// Struktur kabel (jumlah tube dan core) tidak bisa diubah setelah dibuat.
// Kalau salah, hapus kabelnya lalu buat ulang.
export class UpdateCableDto extends PartialType(
  OmitType(CreateCableDto, ['tubeCount', 'coresPerTube'] as const),
) {}
