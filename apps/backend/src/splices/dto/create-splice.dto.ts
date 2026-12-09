import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { SpliceType } from '@prisma/client';

export class CreateSpliceDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  closureId!: number;

  @ApiProperty({ example: 1, description: 'ID core pertama' })
  @IsInt()
  coreAId!: number;

  @ApiProperty({ example: 25, description: 'ID core kedua' })
  @IsInt()
  coreBId!: number;

  @ApiPropertyOptional({ example: 'FUSION', enum: SpliceType })
  @IsOptional()
  @IsEnum(SpliceType)
  spliceType?: SpliceType;

  @ApiPropertyOptional({ example: 0.05, description: 'Redaman sambungan (dB)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  lossDb?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  trayNo?: number;

  @ApiPropertyOptional({ example: '2026-11-01T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  splicedAt?: string;

  @ApiPropertyOptional({ example: 'Disambung oleh tim A' })
  @IsOptional()
  @IsString()
  note?: string;
}
