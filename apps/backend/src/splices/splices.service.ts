import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSpliceDto } from './dto/create-splice.dto';
import { UpdateSpliceDto } from './dto/update-splice.dto';

const CORE_INCLUDE = {
  tube: {
    include: { cable: { select: { id: true, code: true, name: true } } },
  },
} satisfies Prisma.CoreInclude;

const SPLICE_INCLUDE = {
  closure: { select: { id: true, code: true, name: true } },
  coreA: { include: CORE_INCLUDE },
  coreB: { include: CORE_INCLUDE },
} satisfies Prisma.SpliceInclude;

type SpliceWithRelations = Prisma.SpliceGetPayload<{
  include: typeof SPLICE_INCLUDE;
}>;

@Injectable()
export class SplicesService {
  constructor(private readonly prisma: PrismaService) {}

  private describeCore(core: SpliceWithRelations['coreA']) {
    return {
      id: core.id,
      cable: core.tube.cable,
      tubeNumber: core.tube.tubeNumber,
      tubeColor: core.tube.color,
      coreNumber: core.coreNumber,
      coreColor: core.color,
      status: core.status,
    };
  }

  private toView(s: SpliceWithRelations) {
    return {
      id: s.id,
      closure: s.closure,
      coreA: this.describeCore(s.coreA),
      coreB: this.describeCore(s.coreB),
      spliceType: s.spliceType,
      lossDb: s.lossDb,
      trayNo: s.trayNo,
      splicedAt: s.splicedAt,
      note: s.note,
    };
  }

  private parseOptionalInt(name: string, value?: string) {
    if (value === undefined || value === '') return undefined;
    const n = Number(value);
    if (!Number.isInteger(n))
      throw new BadRequestException(`${name} harus berupa angka bulat`);
    return n;
  }

  async findAll(closureId?: string, coreId?: string) {
    const closureIdNum = this.parseOptionalInt('closureId', closureId);
    const coreIdNum = this.parseOptionalInt('coreId', coreId);

    const data = await this.prisma.splice.findMany({
      where: {
        ...(closureIdNum !== undefined ? { closureId: closureIdNum } : {}),
        ...(coreIdNum !== undefined
          ? { OR: [{ coreAId: coreIdNum }, { coreBId: coreIdNum }] }
          : {}),
      },
      include: SPLICE_INCLUDE,
      orderBy: [{ trayNo: 'asc' }, { id: 'asc' }],
    });
    return data.map((s) => this.toView(s));
  }

  async findOne(id: number) {
    const splice = await this.prisma.splice.findUnique({
      where: { id },
      include: SPLICE_INCLUDE,
    });
    if (!splice)
      throw new NotFoundException(`Splice dengan ID ${id} tidak ditemukan`);
    return this.toView(splice);
  }

  async create(dto: CreateSpliceDto) {
    if (dto.coreAId === dto.coreBId) {
      throw new BadRequestException('Core A dan core B tidak boleh sama');
    }

    const closure = await this.prisma.closure.findUnique({
      where: { id: dto.closureId },
    });
    if (!closure)
      throw new NotFoundException(
        `Closure ID ${dto.closureId} tidak ditemukan`,
      );

    const cores = await this.prisma.core.findMany({
      where: { id: { in: [dto.coreAId, dto.coreBId] } },
      include: { tube: { include: { cable: { include: { ends: true } } } } },
    });

    for (const [label, coreId] of [
      ['A', dto.coreAId],
      ['B', dto.coreBId],
    ] as const) {
      const core = cores.find((c) => c.id === coreId);
      if (!core)
        throw new NotFoundException(
          `Core ${label} (ID ${coreId}) tidak ditemukan`,
        );

      const cable = core.tube.cable;
      const name = `${cable.code} / tube ${core.tube.tubeNumber} / core ${core.coreNumber}`;

      if (!cable.ends.some((e) => e.closureId === closure.id)) {
        throw new BadRequestException(
          `Core ${label} (${name}) tidak bisa disambung: kabel ${cable.code} tidak berujung di closure ${closure.code}`,
        );
      }
      if (core.status === 'DAMAGED') {
        throw new BadRequestException(
          `Core ${label} (${name}) berstatus DAMAGED`,
        );
      }
    }

    const existing = await this.prisma.splice.findFirst({
      where: {
        closureId: closure.id,
        OR: [
          { coreAId: { in: [dto.coreAId, dto.coreBId] } },
          { coreBId: { in: [dto.coreAId, dto.coreBId] } },
        ],
      },
    });
    if (existing) {
      throw new BadRequestException(
        `Salah satu core sudah punya sambungan di closure ${closure.code} (splice ID ${existing.id})`,
      );
    }

    // updateMany dulu supaya status core di response sudah USED
    const [, splice] = await this.prisma.$transaction([
      this.prisma.core.updateMany({
        where: {
          id: { in: [dto.coreAId, dto.coreBId] },
          status: { in: ['FREE', 'RESERVED'] },
        },
        data: { status: 'USED' },
      }),
      this.prisma.splice.create({
        data: {
          closureId: dto.closureId,
          coreAId: dto.coreAId,
          coreBId: dto.coreBId,
          spliceType: dto.spliceType,
          lossDb: dto.lossDb,
          trayNo: dto.trayNo,
          splicedAt: dto.splicedAt ? new Date(dto.splicedAt) : undefined,
          note: dto.note,
        },
        include: SPLICE_INCLUDE,
      }),
    ]);

    return this.toView(splice);
  }

  async update(id: number, dto: UpdateSpliceDto) {
    await this.findOne(id);
    const splice = await this.prisma.splice.update({
      where: { id },
      data: {
        spliceType: dto.spliceType,
        lossDb: dto.lossDb,
        trayNo: dto.trayNo,
        splicedAt: dto.splicedAt ? new Date(dto.splicedAt) : undefined,
        note: dto.note,
      },
      include: SPLICE_INCLUDE,
    });
    return this.toView(splice);
  }

  async remove(id: number) {
    const splice = await this.prisma.splice.findUnique({ where: { id } });
    if (!splice)
      throw new NotFoundException(`Splice dengan ID ${id} tidak ditemukan`);

    await this.prisma.$transaction(async (tx) => {
      await tx.splice.delete({ where: { id } });

      // Core kembali FREE hanya kalau tidak punya sambungan lain (di closure lain)
      for (const coreId of [splice.coreAId, splice.coreBId]) {
        const remaining = await tx.splice.count({
          where: { OR: [{ coreAId: coreId }, { coreBId: coreId }] },
        });
        if (remaining === 0) {
          await tx.core.updateMany({
            where: { id: coreId, status: 'USED' },
            data: { status: 'FREE' },
          });
        }
      }
    });

    return { id };
  }

  // Untuk form input di frontend: semua core dari kabel yang berujung di closure ini,
  // lengkap dengan penanda sudah tersambung atau belum.
  async coresOfClosure(closureId: number) {
    const closure = await this.prisma.closure.findUnique({
      where: { id: closureId },
      include: {
        cableEnds: {
          orderBy: { cableId: 'asc' },
          include: {
            cable: {
              include: {
                tubes: {
                  orderBy: { tubeNumber: 'asc' },
                  include: { cores: { orderBy: { coreNumber: 'asc' } } },
                },
              },
            },
          },
        },
      },
    });
    if (!closure)
      throw new NotFoundException(`Closure ID ${closureId} tidak ditemukan`);

    const splices = await this.prisma.splice.findMany({
      where: { closureId },
      select: { id: true, coreAId: true, coreBId: true },
    });
    const spliceByCore = new Map<number, number>();
    for (const s of splices) {
      spliceByCore.set(s.coreAId, s.id);
      spliceByCore.set(s.coreBId, s.id);
    }

    return {
      closure: { id: closure.id, code: closure.code, name: closure.name },
      cables: closure.cableEnds.map((end) => ({
        endLabel: end.endLabel,
        cable: { id: end.cable.id, code: end.cable.code, name: end.cable.name },
        tubes: end.cable.tubes.map((t) => ({
          tubeNumber: t.tubeNumber,
          color: t.color,
          cores: t.cores.map((c) => ({
            id: c.id,
            coreNumber: c.coreNumber,
            color: c.color,
            status: c.status,
            spliceId: spliceByCore.get(c.id) ?? null,
          })),
        })),
      })),
    };
  }
}
