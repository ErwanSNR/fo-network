import { Controller, Get, Param, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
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
   @ApiOperation({
    summary: 'Telusuri jalur antar dua site',
    description:
      'Mengembalikan semua core yang menghubungkan site asal ke site tujuan, lengkap dengan kabel, tube, core, closure, dan splice yang dilewati. Untuk arah sebaliknya, tukar fromSiteId dan toSiteId. otherOutcomes menunjukkan core lain dari site asal yang berakhir di tempat lain, berguna untuk mencari sambungan yang belum dibuat.',
  })
  traceBetweenSites(@Query() query: TraceSitesQueryDto) {
    return this.traceService.traceBetweenSites(query);
  }

  @Get('core/:coreId')
  @ResponseMessage('Jalur core berhasil ditelusuri')
  @ApiOperation({
    summary: 'Telusuri satu core dari ujung ke ujung',
    description: 'Mengikuti sambungan ke dua arah sampai berhenti di site atau ujung terbuka (core belum disambung).',
  })
  traceCore(@Param('coreId', ParseIntPipe) coreId: number) {
    return this.traceService.traceCore(coreId);
  }

  @Get('circuit/:circuitId')
  @ResponseMessage('Penelusuran circuit berhasil diambil')
   @ApiOperation({
    summary: 'Telusuri jalur sebuah circuit',
    description: 'Sama seperti trace antar site, memakai dua site ujung milik circuit.',
  })
  traceCircuit(
    @Param('circuitId', ParseIntPipe) circuitId: number,
    @Query('onlyInUse') onlyInUse?: string,
  ) {
    return this.traceService.traceCircuit(circuitId, onlyInUse === 'true');
  }

  @Get('impact')
  @ResponseMessage('Analisis dampak gangguan berhasil diambil')
   @ApiOperation({
    summary: 'Analisis dampak gangguan',
    description:
      'Menampilkan jalur, site, client, dan circuit yang terkena kalau satu kabel, closure, atau site terganggu. Core dianggap terdampak kalau berstatus USED atau punya splice.',
  })
  impact(@Query() query: TraceImpactQueryDto) {
    return this.traceService.impact(query);
  }
}