import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  private async ensureSite(siteId: number) {
    const site = await this.prisma.site.findUnique({ where: { id: siteId } });
    if (!site)
      throw new NotFoundException(`Site dengan ID ${siteId} tidak ditemukan`);
  }

  findAll(siteId?: string, search?: string) {
    const siteIdNum = siteId ? Number(siteId) : undefined;
    if (siteId && Number.isNaN(siteIdNum)) {
      throw new BadRequestException('siteId harus berupa angka');
    }
    return this.prisma.client.findMany({
      where: {
        ...(siteIdNum ? { siteId: siteIdNum } : {}),
        ...(search ? { name: { contains: search } } : {}),
      },
      include: { site: { select: { id: true, name: true, type: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: number) {
    const client = await this.prisma.client.findUnique({
      where: { id },
      include: { site: true, circuits: true },
    });
    if (!client)
      throw new NotFoundException(`Client dengan ID ${id} tidak ditemukan`);
    return client;
  }

  async create(dto: CreateClientDto) {
    await this.ensureSite(dto.siteId);
    return this.prisma.client.create({ data: dto });
  }

  async update(id: number, dto: UpdateClientDto) {
    await this.findOne(id);
    if (dto.siteId !== undefined) await this.ensureSite(dto.siteId);
    return this.prisma.client.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.client.delete({ where: { id } });
    return { id };
  }
}
