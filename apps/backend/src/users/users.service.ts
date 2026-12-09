import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';

const SAFE_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
} as const;

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  // Buat admin pertama dari .env kalau belum ada admin sama sekali
  async onModuleInit() {
    const adminCount = await this.prisma.appUser.count({
      where: { role: 'ADMIN' },
    });
    if (adminCount > 0) return;

    const email = this.config.get<string>('ADMIN_EMAIL');
    const password = this.config.get<string>('ADMIN_PASSWORD');
    if (!email || !password) {
      this.logger.warn(
        'Belum ada admin dan ADMIN_EMAIL/ADMIN_PASSWORD belum diisi di .env',
      );
      return;
    }

    await this.prisma.appUser.create({
      data: {
        name: this.config.get<string>('ADMIN_NAME') ?? 'Administrator',
        email,
        passwordHash: await bcrypt.hash(password, 10),
        role: 'ADMIN',
      },
    });
    this.logger.log(`Admin pertama dibuat: ${email}`);
  }

  async create(dto: CreateUserDto) {
    return this.prisma.appUser.create({
      data: {
        name: dto.name,
        email: dto.email,
        passwordHash: await bcrypt.hash(dto.password, 10),
        role: dto.role,
      },
      select: SAFE_SELECT,
    });
  }

  findAll() {
    return this.prisma.appUser.findMany({
      select: SAFE_SELECT,
      orderBy: { id: 'asc' },
    });
  }

  async remove(id: number) {
    const user = await this.prisma.appUser.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User tidak ditemukan');
    await this.prisma.appUser.delete({ where: { id } });
    return { id };
  }
}
