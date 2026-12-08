import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCableDto, CableEndDto } from './dto/create-cable.dto';
import { UpdateCableDto } from './dto/update-cable.dto';
import { UpdateCoreStatusDto } from './dto/update-core-status.dto';
import { fiberColor } from './fiber-colors';

const END_INCLUDE = {
  site: { select: { id: true, name: true, type: true } },
  closure: { select: { id: true, code: true, name: true } },
} as const;

@Injectable()
export class CablesService {
  constructor(private readonly prisma: PrismaService) {}

  // Ujung kabel harus terhubung ke TEPAT SATU: site atau closure, dan datanya harus ada
  private async validateEnd(label: 'A' | 'B', end: CableEndDto) {
    const hasSite = end.siteId !== undefined;
    const hasClosure = end.closureId !== undefined;
    if (hasSite === hasClosure) {
      throw new BadRequestException(
        `Ujung ${label} harus diisi salah satu: siteId atau closureId`,
      );
    }
    if (end.siteId !== undefined) {
      const site = await this.prisma.site.findUnique({
        where: { id: end.siteId },
      });
      if (!site)
        throw new NotFoundException(
          `Ujung ${label}: site ID ${end.siteId} tidak ditemukan`,
        );
    } else if (end.closureId !== undefined) {
      const closure = await this.prisma.closure.findUnique({
        where: { id: end.closureId },
      });
      if (!closure) {
        throw new NotFoundException(
          `Ujung ${label}: closure ID ${end.closureId} tidak ditemukan`,
        );
      }
    }
  }

  findAll(search?: string) {
    return this.prisma.cable.findMany({
      where: search
        ? {
            OR: [
              { code: { contains: search } },
              { name: { contains: search } },
            ],
          }
        : {},
      include: { ends: { include: END_INCLUDE, orderBy: { endLabel: 'asc' } } },
      orderBy: { code: 'asc' },
    });
  }

  async findOne(id: number) {
    const cable = await this.prisma.cable.findUnique({
      where: { id },
      include: {
        ends: { include: END_INCLUDE, orderBy: { endLabel: 'asc' } },
        tubes: {
          orderBy: { tubeNumber: 'asc' },
          include: { cores: { orderBy: { coreNumber: 'asc' } } },
        },
      },
    });
    if (!cable)
      throw new NotFoundException(`Kabel dengan ID ${id} tidak ditemukan`);
    return cable;
  }

  async create(dto: CreateCableDto) {
    await this.validateEnd('A', dto.endA);
    await this.validateEnd('B', dto.endB);

    const cable = await this.prisma.cable.create({
      data: {
        code: dto.code,
        name: dto.name,
        cableType: dto.cableType,
        tubeCount: dto.tubeCount,
        coreCount: dto.tubeCount * dto.coresPerTube,
        lengthM: dto.lengthM,
        installedAt: dto.installedAt ? new Date(dto.installedAt) : undefined,
        ends: {
          create: [
            {
              endLabel: 'A',
              siteId: dto.endA.siteId,
              closureId: dto.endA.closureId,
            },
            {
              endLabel: 'B',
              siteId: dto.endB.siteId,
              closureId: dto.endB.closureId,
            },
          ],
        },
        // Tube dan core dibuat otomatis, semuanya dalam satu transaksi
        tubes: {
          create: Array.from({ length: dto.tubeCount }, (_, t) => ({
            tubeNumber: t + 1,
            color: fiberColor(t + 1),
            coreCapacity: dto.coresPerTube,
            cores: {
              create: Array.from({ length: dto.coresPerTube }, (_, c) => ({
                coreNumber: c + 1,
                color: fiberColor(c + 1),
              })),
            },
          })),
        },
      },
    });

    return this.findOne(cable.id);
  }

  async update(id: number, dto: UpdateCableDto) {
    await this.findOne(id);

    if (dto.endA || dto.endB) {
      // Ujung kabel tidak boleh diubah kalau core-nya sudah punya sambungan
      const spliceCount = await this.prisma.splice.count({
        where: {
          OR: [
            { coreA: { tube: { cableId: id } } },
            { coreB: { tube: { cableId: id } } },
          ],
        },
      });
      if (spliceCount > 0) {
        throw new BadRequestException(
          'Ujung kabel tidak bisa diubah karena core-nya sudah memiliki sambungan (splice).',
        );
      }
      if (dto.endA) await this.validateEnd('A', dto.endA);
      if (dto.endB) await this.validateEnd('B', dto.endB);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.cable.update({
        where: { id },
        data: {
          code: dto.code,
          name: dto.name,
          cableType: dto.cableType,
          lengthM: dto.lengthM,
          installedAt: dto.installedAt ? new Date(dto.installedAt) : undefined,
        },
      });
      if (dto.endA) {
        await tx.cableEnd.update({
          where: { cableId_endLabel: { cableId: id, endLabel: 'A' } },
          data: {
            siteId: dto.endA.siteId ?? null,
            closureId: dto.endA.closureId ?? null,
          },
        });
      }
      if (dto.endB) {
        await tx.cableEnd.update({
          where: { cableId_endLabel: { cableId: id, endLabel: 'B' } },
          data: {
            siteId: dto.endB.siteId ?? null,
            closureId: dto.endB.closureId ?? null,
          },
        });
      }
    });

    return this.findOne(id);
  }

  async remove(id: number) {
    await this.findOne(id);
    // Gagal otomatis (P2003) kalau core-nya masih punya splice
    await this.prisma.cable.delete({ where: { id } });
    return { id };
  }

  async updateCoreStatus(coreId: number, dto: UpdateCoreStatusDto) {
    const core = await this.prisma.core.findUnique({ where: { id: coreId } });
    if (!core)
      throw new NotFoundException(`Core dengan ID ${coreId} tidak ditemukan`);
    return this.prisma.core.update({
      where: { id: coreId },
      data: { status: dto.status },
    });
  }
}
