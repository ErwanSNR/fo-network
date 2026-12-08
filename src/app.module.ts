import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { SitesModule } from './sites/sites.module';
import { ClientsModule } from './clients/clients.module';
import { ClosuresModule } from './closures/closures.module';
import { CablesModule } from './cables/cables.module';
import { SplicesModule } from './splices/splices.module';
import { TraceModule } from './trace/trace.module';
import { CircuitsModule } from './circuits/circuits.module';
import { TopologyModule } from './topology/topology.module';
import { AuditModule } from './audit/audit.module';


@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    SitesModule,
    ClientsModule,
    ClosuresModule,
    CablesModule,
    CablesModule,
    SplicesModule, 
    SplicesModule, 
    TraceModule, 
    TraceModule, 
    CircuitsModule, 
    TopologyModule, 
    CircuitsModule, 
    TopologyModule, 
    AuditModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}