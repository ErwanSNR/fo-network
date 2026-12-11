import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { SiteType } from '@prisma/client';

// Form di frontend sering mengirim angka sebagai teks ("-7.97") dan "" untuk kolom yang kosong.
const toNumberOrNull = ({ value }: { value: unknown }) => {
  if (value === undefined) return undefined;
  if (value === '' || value === null) return null;
  return typeof value === 'string' ? Number(value) : value;
};
const emptyToNull = ({ value }: { value: unknown }) => (value === '' ? null : value);

export class CreateSiteDto {
  @ApiProperty({ example: 'Hotel Trio' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({ example: 'BUILDING', enum: SiteType })
  @IsOptional()
  @IsEnum(SiteType)
  type?: SiteType;

  @ApiPropertyOptional({ example: 'Jl. Merdeka No. 10' })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: -7.9797 })
  @IsOptional()
  @Transform(toNumberOrNull)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiPropertyOptional({ example: 112.6304 })
  @IsOptional()
  @Transform(toNumberOrNull)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;
}