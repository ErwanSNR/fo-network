import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClosureDto } from './dto/create-closure.dto';
import { UpdateClosureDto } from './dto/update-closure.dto';

@Injectable()
export class ClosuresService {
  constructor(private readonly prisma: PrismaService) {}

  private async ensureSite(siteId: number) {
    const site = await this.prisma.site.findUnique({ where: { id: siteId } });
    if (!site)
      throw new NotFoundException(`Site dengan ID ${siteId} tidak ditemukan`);
  }

  findAll(search?: string) {
    return this.prisma.closure.findMany({
      where: search
        ? {
            OR: [
              { code: { contains: search } },
              { name: { contains: search } },
            ],
          }
        : {},
      include: {
        site: { select: { id: true, name: true } },
        _count: { select: { splices: true, cableEnds: true } },
      },
      orderBy: { code: 'asc' },
    });
  }

  async findOne(id: number) {
    const closure = await this.prisma.closure.findUnique({
      where: { id },
      include: {
        site: { select: { id: true, name: true, type: true } },
        cableEnds: {
          include: {
            cable: {
              select: { id: true, code: true, name: true, coreCount: true },
            },
          },
        },
        _count: { select: { splices: true } },
      },
    });
    if (!closure)
      throw new NotFoundException(`Closure dengan ID ${id} tidak ditemukan`);
    return closure;
  }

  async create(dto: CreateClosureDto) {
    if (dto.siteId !== undefined) await this.ensureSite(dto.siteId);
    return this.prisma.closure.create({ data: dto });
  }

  async update(id: number, dto: UpdateClosureDto) {
    await this.findOne(id);
    if (dto.siteId !== undefined) await this.ensureSite(dto.siteId);
    return this.prisma.closure.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.closure.delete({ where: { id } });
    return { id };
  }
}
