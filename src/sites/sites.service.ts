import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SiteType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSiteDto } from './dto/create-site.dto';
import { UpdateSiteDto } from './dto/update-site.dto';

@Injectable()
export class SitesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(search?: string, type?: string) {
    if (type && !Object.values(SiteType).includes(type as SiteType)) {
      throw new BadRequestException(
        `type harus salah satu dari: ${Object.values(SiteType).join(', ')}`,
      );
    }
    return this.prisma.site.findMany({
      where: {
        ...(search ? { name: { contains: search } } : {}),
        ...(type ? { type: type as SiteType } : {}),
      },
      include: { _count: { select: { clients: true, closures: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: number) {
    const site = await this.prisma.site.findUnique({
      where: { id },
      include: {
        clients: true,
        closures: { select: { id: true, code: true, name: true } },
        cableEnds: {
          include: { cable: { select: { id: true, code: true, name: true } } },
        },
      },
    });
    if (!site)
      throw new NotFoundException(`Site dengan ID ${id} tidak ditemukan`);
    return site;
  }

  create(dto: CreateSiteDto) {
    return this.prisma.site.create({ data: dto });
  }

  async update(id: number, dto: UpdateSiteDto) {
    await this.findOne(id);
    return this.prisma.site.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.site.delete({ where: { id } });
    return { id };
  }
}
