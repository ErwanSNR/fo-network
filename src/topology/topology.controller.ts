import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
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
  build(@Query() query: TopologyQueryDto) {
    return this.topologyService.build(query);
  }
}