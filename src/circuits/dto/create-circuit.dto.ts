import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateCircuitDto {
  @ApiProperty({ example: 'Hotel Trio - Kantor Pusat' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 1, description: 'ID site ujung A' })
  @IsInt()
  siteAId!: number;

  @ApiProperty({ example: 2, description: 'ID site ujung B' })
  @IsInt()
  siteBId!: number;

  @ApiPropertyOptional({ example: 1, description: 'ID client pemilik layanan' })
  @IsOptional()
  @IsInt()
  clientId?: number;

  @ApiPropertyOptional({ example: 'ACTIVE' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ example: 'Link utama kantor pusat' })
  @IsOptional()
  @IsString()
  note?: string;
}