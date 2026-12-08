import { Module } from '@nestjs/common';
import { SplicesController } from './splices.controller';
import { SplicesService } from './splices.service';
import { SplicesImportService } from './splices-import.service';

@Module({
  controllers: [SplicesController],
  providers: [SplicesService, SplicesImportService],
})
export class SplicesModule {}
