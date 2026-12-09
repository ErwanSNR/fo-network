import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional } from 'class-validator';

const toBoolean = ({ value }: { value: unknown }) =>
  value === undefined ? undefined : value === true || value === 'true';

export class TopologyQueryDto {
  @ApiPropertyOptional({
    example: 'NETWORK',
    enum: ['NETWORK', 'OBJECT'],
    description: 'NETWORK = kabel sebagai edge (default). OBJECT = kabel sebagai node.',
  })
  @IsOptional()
  @IsIn(['NETWORK', 'OBJECT'])
  mode?: 'NETWORK' | 'OBJECT';

  @ApiPropertyOptional({ example: true, description: 'false = sembunyikan node client (default true)' })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  includeClients?: boolean;
}