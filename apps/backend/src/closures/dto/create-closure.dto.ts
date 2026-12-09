import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateClosureDto {
  @ApiProperty({ example: 'CL-001' })
  @IsString()
  @IsNotEmpty()
  code!: string;

  @ApiProperty({ example: 'Closure Jl. Merdeka tiang 12' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({
    example: 1,
    description: 'Isi jika closure berada di dalam sebuah site',
  })
  @IsOptional()
  @IsInt()
  siteId?: number;

  @ApiPropertyOptional({ example: 'DOME' })
  @IsOptional()
  @IsString()
  closureType?: string;

  @ApiPropertyOptional({ example: -7.9797 })
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiPropertyOptional({ example: 112.6304 })
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @ApiPropertyOptional({ example: 'Dekat tiang listrik, depan toko' })
  @IsOptional()
  @IsString()
  locationNote?: string;
}
