import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags,ApiOperation } from '@nestjs/swagger';
import { TopologyService } from './topology.service';
import { TopologyQueryDto } from './dto/topology-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ResponseMessage } from '../common/decorators/response-message.decorator';

@ApiTags('topology')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('topology')
export class TopologyController {
  constructor(private readonly topologyService: TopologyService) {}

  @Get()
  @ResponseMessage('Data topology berhasil diambil')
   @ApiOperation({
    summary: 'Data node dan edge topology',
    description:
      'mode=NETWORK: site/closure/client sebagai node, kabel sebagai edge. mode=OBJECT: kabel juga jadi node. Node yang punya position bisa digambar di peta, yang position-nya null perlu layout otomatis.',
  })
  build(@Query() query: TopologyQueryDto) {
    return this.topologyService.build(query);
  }
}