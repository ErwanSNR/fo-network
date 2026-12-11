import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCableDto, CableEndDto } from './dto/create-cable.dto';
import { UpdateCableDto } from './dto/update-cable.dto';
import { UpdateCoreStatusDto } from './dto/update-core-status.dto';
import { fiberColor } from './fiber-colors';
import {
  CoreStatusKey,
  countCoreStats,
  emptyCoreStats,
  endKind,
  isSameEnd,
} from './cable-end.util';

const END_INCLUDE = {
  site: { select: { id: true, name: true, type: true } },
  closure: { select: { id: true, code: true, name: true } },
} as const;

const SPLICE_REF = {
  id: true,
  closure: { select: { id: true, code: true, name: true } },
} as const;

@Injectable()
export class CablesService {
  constructor(private readonly prisma: PrismaService) {}

  private parseId(name: string, value?: string) {
    if (value === undefined || value === '') return undefined;
    const n = Number(value);
    if (!Number.isInteger(n)) throw new BadRequestException(`${name} harus berupa angka bulat`);
    return n;
  }

  // Tambahkan endA dan endB (bentuknya sama dengan body POST/PATCH) di samping array ends
  private presentEnds<
    T extends {
      ends: {
        endLabel: string;
        siteId: number | null;
        closureId: number | null;
        site: unknown;
        closure: unknown;
      }[];
    },
  >(cable: T) {
    const pick = (label: 'A' | 'B') => {
      const e = cable.ends.find((x) => x.endLabel === label);
      return e
        ? { siteId: e.siteId, closureId: e.closureId, site: e.site, closure: e.closure }
        : null;
    };
    return { ...cable, endA: pick('A'), endB: pick('B') };
  }

  // Ujung kabel harus terhubung ke TEPAT SATU: site atau closure, dan datanya harus ada
  private async validateEnd(label: 'A' | 'B', end: CableEndDto) {
    const kind = endKind(end);
    if (!kind) {
      throw new BadRequestException(`Ujung ${label} harus diisi salah satu: siteId atau closureId`);
    }
    if (kind === 'site') {
      const site = await this.prisma.site.findUnique({ where: { id: end.siteId! } });
      if (!site) throw new NotFoundException(`Ujung ${label}: site ID ${end.siteId} tidak ditemukan`);
    } else {
      const closure = await this.prisma.closure.findUnique({ where: { id: end.closureId! } });
      if (!closure) {
        throw new NotFoundException(`Ujung ${label}: closure ID ${end.closureId} tidak ditemukan`);
      }
    }
  }

  // Jumlah core per status untuk beberapa kabel sekaligus
  private async coreStatsByCable(cableIds: number[]) {
    const result = new Map<number, Record<CoreStatusKey, number>>();
    if (cableIds.length === 0) return result;

    const tubes = await this.prisma.tube.findMany({
      where: { cableId: { in: cableIds } },
      select: { id: true, cableId: true },
    });
    const tubeToCable = new Map(tubes.map((t) => [t.id, t.cableId]));
    const groups = await this.prisma.core.groupBy({
      by: ['tubeId', 'status'],
      where: { tubeId: { in: tubes.map((t) => t.id) } },
      _count: { _all: true },
    });
    for (const g of groups) {
      const cableId = tubeToCable.get(g.tubeId);
      if (cableId === undefined) continue;
      const stats = result.get(cableId) ?? emptyCoreStats();
      stats[g.status] += g._count._all;
      result.set(cableId, stats);
    }
    return result;
  }

  async findAll(search?: string, closureId?: string, siteId?: string) {
    const closureIdNum = this.parseId('closureId', closureId);
    const siteIdNum = this.parseId('siteId', siteId);

    // Filter ujung kabel: closureId = kabel yang berujung di closure itu, siteId = di site itu
    const endFilters: Prisma.CableWhereInput[] = [];
    if (closureIdNum !== undefined) endFilters.push({ ends: { some: { closureId: closureIdNum } } });
    if (siteIdNum !== undefined) endFilters.push({ ends: { some: { siteId: siteIdNum } } });

    const cables = await this.prisma.cable.findMany({
      where: {
        ...(search
          ? { OR: [{ code: { contains: search } }, { name: { contains: search } }] }
          : {}),
        ...(endFilters.length > 0 ? { AND: endFilters } : {}),
      },
      include: { ends: { include: END_INCLUDE, orderBy: { endLabel: 'asc' } } },
      orderBy: { code: 'asc' },
    });

    const stats = await this.coreStatsByCable(cables.map((c) => c.id));
    return cables.map((c) =>
      this.presentEnds({ ...c, coreStats: stats.get(c.id) ?? emptyCoreStats() }),
    );
  }

  async findOne(id: number) {
    const cable = await this.prisma.cable.findUnique({
      where: { id },
      include: {
        ends: { include: END_INCLUDE, orderBy: { endLabel: 'asc' } },
        tubes: {
          orderBy: { tubeNumber: 'asc' },
          include: {
            cores: {
              orderBy: { coreNumber: 'asc' },
              include: {
                splicesA: { select: SPLICE_REF },
                splicesB: { select: SPLICE_REF },
              },
            },
          },
        },
      },
    });
    if (!cable) throw new NotFoundException(`Kabel dengan ID ${id} tidak ditemukan`);

    // Tiap core membawa statusnya sendiri dan daftar closure tempat ia tersambung
    const tubes = cable.tubes.map((t) => {
      const cores = t.cores.map(({ splicesA, splicesB, ...core }) => ({
        ...core,
        connections: [...splicesA, ...splicesB].map((s) => ({
          spliceId: s.id,
          closureId: s.closure.id,
          closureCode: s.closure.code,
          closureName: s.closure.name,
        })),
      }));
      return { ...t, cores, coreStats: countCoreStats(cores) };
    });
    const coreStats = countCoreStats(tubes.flatMap((t) => t.cores));

    return this.presentEnds({ ...cable, tubes, coreStats });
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
            { endLabel: 'A', siteId: dto.endA.siteId ?? null, closureId: dto.endA.closureId ?? null },
            { endLabel: 'B', siteId: dto.endB.siteId ?? null, closureId: dto.endB.closureId ?? null },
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
    const cable = await this.prisma.cable.findUnique({ where: { id }, include: { ends: true } });
    if (!cable) throw new NotFoundException(`Kabel dengan ID ${id} tidak ditemukan`);

    // Hanya ujung yang BENAR-BENAR berubah yang diproses. Form edit sering mengirim ulang
    // endA/endB apa adanya, dan itu tidak boleh dianggap perubahan.
    const currentA = cable.ends.find((e) => e.endLabel === 'A');
    const currentB = cable.ends.find((e) => e.endLabel === 'B');
    const newA = dto.endA !== undefined && !isSameEnd(currentA, dto.endA) ? dto.endA : null;
    const newB = dto.endB !== undefined && !isSameEnd(currentB, dto.endB) ? dto.endB : null;

    if (newA || newB) {
      // Ujung kabel tidak boleh dipindah kalau core-nya sudah punya sambungan
      const spliceCount = await this.prisma.splice.count({
        where: {
          OR: [{ coreA: { tube: { cableId: id } } }, { coreB: { tube: { cableId: id } } }],
        },
      });
      if (spliceCount > 0) {
        throw new BadRequestException(
          'Ujung kabel tidak bisa dipindah karena core-nya sudah memiliki sambungan (splice). Hapus sambungannya dulu.',
        );
      }
      if (newA) await this.validateEnd('A', newA);
      if (newB) await this.validateEnd('B', newB);
    }

    // null berarti "kosongkan", undefined berarti "jangan diubah"
    const installedAt = dto.installedAt as string | null | undefined;

    await this.prisma.$transaction(async (tx) => {
      await tx.cable.update({
        where: { id },
        data: {
          code: dto.code,
          name: dto.name,
          cableType: dto.cableType,
          lengthM: dto.lengthM,
          installedAt: installedAt === null ? null : installedAt ? new Date(installedAt) : undefined,
        },
      });
      if (newA) {
        await tx.cableEnd.update({
          where: { cableId_endLabel: { cableId: id, endLabel: 'A' } },
          data: { siteId: newA.siteId ?? null, closureId: newA.closureId ?? null },
        });
      }
      if (newB) {
        await tx.cableEnd.update({
          where: { cableId_endLabel: { cableId: id, endLabel: 'B' } },
          data: { siteId: newB.siteId ?? null, closureId: newB.closureId ?? null },
        });
      }
    });

    return this.findOne(id);
  }

  async remove(id: number) {
    const cable = await this.prisma.cable.findUnique({ where: { id } });
    if (!cable) throw new NotFoundException(`Kabel dengan ID ${id} tidak ditemukan`);
    // Gagal otomatis (P2003) kalau core-nya masih punya splice
    await this.prisma.cable.delete({ where: { id } });
    return { id };
  }

  async updateCoreStatus(coreId: number, dto: UpdateCoreStatusDto) {
    const core = await this.prisma.core.findUnique({
      where: { id: coreId },
      include: { splicesA: { select: SPLICE_REF }, splicesB: { select: SPLICE_REF } },
    });
    if (!core) throw new NotFoundException(`Core dengan ID ${coreId} tidak ditemukan`);

    // Core yang masih tersambung tidak boleh ditandai kosong/dicadangkan: statusnya jadi bohong
    const connections = [...core.splicesA, ...core.splicesB];
    if (connections.length > 0 && (dto.status === 'FREE' || dto.status === 'RESERVED')) {
      const where = connections.map((s) => s.closure.code).join(', ');
      throw new BadRequestException(
        `Core ini masih tersambung di closure ${where}. Hapus sambungannya dulu sebelum mengubah status menjadi ${dto.status}.`,
      );
    }

    return this.prisma.core.update({ where: { id: coreId }, data: { status: dto.status } });
  }
}