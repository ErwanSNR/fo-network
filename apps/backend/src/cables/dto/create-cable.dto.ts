import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsDefined,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { CableType } from '@prisma/client';

export class CableEndDto {
  @ApiPropertyOptional({
    example: 1,
    description: 'Isi salah satu: siteId ATAU closureId',
  })
  @IsOptional()
  @IsInt()
  siteId?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  closureId?: number;
}

export class CreateCableDto {
  @ApiProperty({ example: 'KBL-001' })
  @IsString()
  @IsNotEmpty()
  code!: string;

  @ApiProperty({ example: 'Kabel Hotel Trio - Closure Merdeka' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({ example: 'UNDERGROUND', enum: CableType })
  @IsOptional()
  @IsEnum(CableType)
  cableType?: CableType;

  @ApiProperty({ example: 2, description: 'Jumlah tube (maks 48)' })
  @IsInt()
  @Min(1)
  @Max(48)
  tubeCount!: number;

  @ApiProperty({ example: 12, description: 'Jumlah core per tube (maks 24)' })
  @IsInt()
  @Min(1)
  @Max(24)
  coresPerTube!: number;

  @ApiPropertyOptional({ example: 1500 })
  @IsOptional()
  @IsInt()
  @Min(0)
  lengthM?: number;

  @ApiPropertyOptional({ example: '2025-06-01T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  installedAt?: string;

  @ApiProperty({ type: CableEndDto, example: { siteId: 1 } })
  @IsDefined()
  @ValidateNested()
  @Type(() => CableEndDto)
  endA!: CableEndDto;

  @ApiProperty({ type: CableEndDto, example: { closureId: 1 } })
  @IsDefined()
  @ValidateNested()
  @Type(() => CableEndDto)
  endB!: CableEndDto;
}
