import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuditService } from './audit.service';
import { AuditQueryDto } from './dto/audit-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ResponseMessage } from '../common/decorators/response-message.decorator';

@ApiTags('audit-logs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @ApiOperation({
    summary: 'Riwayat perubahan data',
    description:
      'Siapa mengubah apa dan kapan, lengkap dengan nilai lama (oldValue) dan nilai baru (newValue). ' +
      'Gunakan entityType + entityId untuk melihat riwayat satu data. Khusus ADMIN.',
  })
  @ResponseMessage('Audit log berhasil diambil')
  findAll(@Query() query: AuditQueryDto) {
    return this.auditService.findAll(query);
  }
}