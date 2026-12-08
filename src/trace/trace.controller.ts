import { Controller, Get, Param, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { TraceService } from './trace.service';
import { TraceImpactQueryDto, TraceSitesQueryDto } from './dto/trace-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ResponseMessage } from '../common/decorators/response-message.decorator';

@ApiTags('trace')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('trace')
export class TraceController {
  constructor(private readonly traceService: TraceService) {}

  @Get('sites')
  @ResponseMessage('Hasil penelusuran jaringan berhasil diambil')
  traceBetweenSites(@Query() query: TraceSitesQueryDto) {
    return this.traceService.traceBetweenSites(query);
  }

  @Get('core/:coreId')
  @ResponseMessage('Jalur core berhasil ditelusuri')
  traceCore(@Param('coreId', ParseIntPipe) coreId: number) {
    return this.traceService.traceCore(coreId);
  }

  @Get('circuit/:circuitId')
  @ResponseMessage('Penelusuran circuit berhasil diambil')
  traceCircuit(
    @Param('circuitId', ParseIntPipe) circuitId: number,
    @Query('onlyInUse') onlyInUse?: string,
  ) {
    return this.traceService.traceCircuit(circuitId, onlyInUse === 'true');
  }

  @Get('impact')
  @ResponseMessage('Analisis dampak gangguan berhasil diambil')
  impact(@Query() query: TraceImpactQueryDto) {
    return this.traceService.impact(query);
  }
}