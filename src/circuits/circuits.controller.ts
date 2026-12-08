import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CircuitsService } from './circuits.service';
import { CreateCircuitDto } from './dto/create-circuit.dto';
import { UpdateCircuitDto } from './dto/update-circuit.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';

@ApiTags('circuits')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('circuits')
export class CircuitsController {
  constructor(private readonly circuitsService: CircuitsService) {}

  @Get()
  @ResponseMessage('Daftar circuit berhasil diambil')
  findAll(
    @Query('siteId') siteId?: string,
    @Query('clientId') clientId?: string,
    @Query('search') search?: string,
  ) {
    return this.circuitsService.findAll(siteId, clientId, search);
  }

  @Get(':id')
  @ResponseMessage('Detail circuit berhasil diambil')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.circuitsService.findOne(id);
  }

  @Post()
  @Roles('ADMIN', 'EDITOR')
  @ResponseMessage('Circuit berhasil dibuat')
  create(@Body() dto: CreateCircuitDto) {
    return this.circuitsService.create(dto);
  }

  @Patch(':id')
  @Roles('ADMIN', 'EDITOR')
  @ResponseMessage('Circuit berhasil diperbarui')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCircuitDto) {
    return this.circuitsService.update(id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN', 'EDITOR')
  @ResponseMessage('Circuit berhasil dihapus')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.circuitsService.remove(id);
  }
}