import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags,ApiQuery } from '@nestjs/swagger';
import { CablesService } from './cables.service';
import { CreateCableDto } from './dto/create-cable.dto';
import { UpdateCableDto } from './dto/update-cable.dto';
import { UpdateCoreStatusDto } from './dto/update-core-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';

@ApiTags('cables')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('cables')
export class CablesController {
  constructor(private readonly cablesService: CablesService) {}

   @Get()
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'closureId', required: false, description: 'Hanya kabel yang berujung di closure ini' })
  @ApiQuery({ name: 'siteId', required: false, description: 'Hanya kabel yang berujung di site ini' })
  @ResponseMessage('Daftar kabel berhasil diambil')
  findAll(
    @Query('search') search?: string,
    @Query('closureId') closureId?: string,
    @Query('siteId') siteId?: string,
  ) {
    return this.cablesService.findAll(search, closureId, siteId);
  }

  @Get(':id')
  @ResponseMessage('Detail kabel berhasil diambil')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.cablesService.findOne(id);
  }

  @Post()
  @Roles('ADMIN', 'EDITOR')
  @ResponseMessage('Kabel berhasil dibuat beserta tube dan core-nya')
  create(@Body() dto: CreateCableDto) {
    return this.cablesService.create(dto);
  }

  @Patch('cores/:coreId/status')
  @Roles('ADMIN', 'EDITOR')
  @ResponseMessage('Status core berhasil diperbarui')
  updateCoreStatus(
    @Param('coreId', ParseIntPipe) coreId: number,
    @Body() dto: UpdateCoreStatusDto,
  ) {
    return this.cablesService.updateCoreStatus(coreId, dto);
  }

  @Patch(':id')
  @Roles('ADMIN', 'EDITOR')
  @ResponseMessage('Kabel berhasil diperbarui')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCableDto) {
    return this.cablesService.update(id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN', 'EDITOR')
  @ResponseMessage('Kabel berhasil dihapus')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.cablesService.remove(id);
  }
}