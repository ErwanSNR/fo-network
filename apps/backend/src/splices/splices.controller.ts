import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { SplicesService } from './splices.service';
import { SplicesImportService } from './splices-import.service';
import { CreateSpliceDto } from './dto/create-splice.dto';
import { UpdateSpliceDto } from './dto/update-splice.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';

interface UploadedCsv {
  buffer: Buffer;
  originalname: string;
  size: number;
}

@ApiTags('splices')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('splices')
export class SplicesController {
  constructor(
    private readonly splicesService: SplicesService,
    private readonly importService: SplicesImportService,
  ) {}

  @Get()
  @ApiQuery({ name: 'closureId', required: false })
  @ApiQuery({ name: 'coreId', required: false })
  @ResponseMessage('Daftar splice berhasil diambil')
  findAll(
    @Query('closureId') closureId?: string,
    @Query('coreId') coreId?: string,
  ) {
    return this.splicesService.findAll(closureId, coreId);
  }

  @Get('closure/:closureId/cores')
  @ResponseMessage('Daftar core pada closure berhasil diambil')
  coresOfClosure(@Param('closureId', ParseIntPipe) closureId: number) {
    return this.splicesService.coresOfClosure(closureId);
  }

  @Get(':id')
  @ResponseMessage('Detail splice berhasil diambil')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.splicesService.findOne(id);
  }

  @Post('import')
  @Roles('ADMIN', 'EDITOR')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiQuery({
    name: 'dryRun',
    required: false,
    description: 'true = hanya validasi file, tidak menyimpan apa pun',
  })
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 2 * 1024 * 1024 } }),
  )
  @ResponseMessage('Import splicing selesai')
  @ApiOperation({
    summary: 'Import splice dari CSV',
    description:
      'Kolom wajib: closure_code, cable_a, tube_a, core_a, cable_b, tube_b, core_b. Kolom opsional: splice_type, loss_db, tray_no, note. Semua baris divalidasi dulu: kalau ada satu yang salah, tidak ada yang disimpan. Pakai dryRun=true untuk hanya mengecek file.',
  })
  importCsv(
    @UploadedFile() file: UploadedCsv | undefined,
    @Query('dryRun') dryRun?: string,
  ) {
    if (!file)
      throw new BadRequestException(
        'File CSV wajib diunggah (nama field: file)',
      );
    if (!file.originalname.toLowerCase().endsWith('.csv')) {
      throw new BadRequestException('Format file harus .csv');
    }
    return this.importService.importCsv(file.buffer, dryRun === 'true');
  }

  @Post()
  @Roles('ADMIN', 'EDITOR')
  @ResponseMessage('Splice berhasil dibuat')
  create(@Body() dto: CreateSpliceDto) {
    return this.splicesService.create(dto);
  }

  @Patch(':id')
  @Roles('ADMIN', 'EDITOR')
  @ResponseMessage('Splice berhasil diperbarui')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateSpliceDto) {
    return this.splicesService.update(id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN', 'EDITOR')
  @ResponseMessage('Splice berhasil dihapus')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.splicesService.remove(id);
  }
}
