import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

const toBoolean = ({ value }: { value: unknown }) => value === true || value === 'true';

export class TraceSitesQueryDto {
  @ApiProperty({ example: 1, description: 'ID site asal (misalnya Hotel Trio)' })
  @Type(() => Number)
  @IsInt()
  fromSiteId!: number;

  @ApiProperty({ example: 2, description: 'ID site tujuan (misalnya kantor)' })
  @Type(() => Number)
  @IsInt()
  toSiteId!: number;

  @ApiPropertyOptional({ example: false, description: 'true = tampilkan hanya jalur yang semua core-nya berstatus USED' })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  onlyInUse?: boolean;

  @ApiPropertyOptional({ example: 200, description: 'Maksimal jalur yang dikembalikan (default 200)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  limit?: number;
}

export const IMPACT_TYPES = ['CABLE', 'CLOSURE', 'SITE'] as const;
export type ImpactType = (typeof IMPACT_TYPES)[number];

export class TraceImpactQueryDto {
  @ApiProperty({ example: 'CLOSURE', enum: IMPACT_TYPES, description: 'Jenis titik yang terganggu' })
  @IsIn(IMPACT_TYPES)
  type!: ImpactType;

  @ApiProperty({ example: 1, description: 'ID kabel / closure / site sesuai type' })
  @Type(() => Number)
  @IsInt()
  id!: number;

  @ApiPropertyOptional({ example: false, description: 'true = sertakan detail hop untuk tiap jalur' })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  detail?: boolean;
}