import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { CoreStatus } from '@prisma/client';

export class UpdateCoreStatusDto {
  @ApiProperty({ example: 'USED', enum: CoreStatus })
  @IsEnum(CoreStatus)
  status!: CoreStatus;
}
