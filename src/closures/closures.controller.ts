import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClosuresService } from './closures.service';
import { CreateClosureDto } from './dto/create-closure.dto';
import { UpdateClosureDto } from './dto/update-closure.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';

@ApiTags('closures')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('closures')
export class ClosuresController {
  constructor(private readonly closuresService: ClosuresService) {}

  @Get()
  @ResponseMessage('Daftar closure berhasil diambil')
  findAll(@Query('search') search?: string) {
    return this.closuresService.findAll(search);
  }

  @Get(':id')
  @ResponseMessage('Detail closure berhasil diambil')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.closuresService.findOne(id);
  }

  @Post()
  @Roles('ADMIN', 'EDITOR')
  @ResponseMessage('Closure berhasil dibuat')
  create(@Body() dto: CreateClosureDto) {
    return this.closuresService.create(dto);
  }

  @Patch(':id')
  @Roles('ADMIN', 'EDITOR')
  @ResponseMessage('Closure berhasil diperbarui')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateClosureDto) {
    return this.closuresService.update(id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN', 'EDITOR')
  @ResponseMessage('Closure berhasil dihapus')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.closuresService.remove(id);
  }
}
