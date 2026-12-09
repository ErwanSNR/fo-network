import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma, SpliceType } from '@prisma/client';
import { parse } from 'csv-parse/sync';
import { PrismaService } from '../prisma/prisma.service';

const MAX_IMPORT_ROWS = 2000;
const MAX_ERRORS_RETURNED = 100;
const REQUIRED_COLUMNS = [
  'closure_code',
  'cable_a',
  'tube_a',
  'core_a',
  'cable_b',
  'tube_b',
  'core_b',
];

type Row = Record<string, string | undefined>;

@Injectable()
export class SplicesImportService {
  constructor(private readonly prisma: PrismaService) {}

  private toInt(value?: string) {
    if (value === undefined || value.trim() === '') return null;
    const n = Number(value);
    return Number.isInteger(n) ? n : null;
  }

  async importCsv(buffer: Buffer, dryRun: boolean) {
    let records: Row[];
    try {
      records = parse(buffer, {
        columns: (header: string[]) =>
          header.map((h) => h.trim().toLowerCase()),
        skip_empty_lines: true,
        trim: true,
        bom: true,
        delimiter: [',', ';'], // Excel versi Indonesia biasanya menyimpan CSV dengan titik koma
      });
    } catch (e) {
      throw new BadRequestException(
        `File CSV tidak bisa dibaca: ${(e as Error).message}`,
      );
    }

    if (records.length === 0) throw new BadRequestException('File CSV kosong');
    if (records.length > MAX_IMPORT_ROWS) {
      throw new BadRequestException(
        `Maksimal ${MAX_IMPORT_ROWS} baris per import`,
      );
    }
    const missing = REQUIRED_COLUMNS.filter((c) => !(c in records[0]));
    if (missing.length > 0) {
      throw new BadRequestException(
        `Kolom wajib tidak ditemukan: ${missing.join(', ')}`,
      );
    }

    // Ambil semua data yang dibutuhkan sekali saja, supaya tidak query per baris
    const closureCodes = [...new Set(records.map((r) => r.closure_code ?? ''))];
    const cableCodes = new Set<string>();
    for (const r of records) {
      cableCodes.add(r.cable_a ?? '');
      cableCodes.add(r.cable_b ?? '');
    }

    const closures = await this.prisma.closure.findMany({
      where: { code: { in: closureCodes } },
    });
    const cables = await this.prisma.cable.findMany({
      where: { code: { in: [...cableCodes] } },
      include: { ends: true, tubes: { include: { cores: true } } },
    });
    const existing = await this.prisma.splice.findMany({
      where: { closureId: { in: closures.map((c) => c.id) } },
      select: { closureId: true, coreAId: true, coreBId: true },
    });

    const closureByCode = new Map(closures.map((c) => [c.code, c]));
    const cableByCode = new Map(cables.map((c) => [c.code, c]));
    const usedInClosure = new Map<number, Set<number>>();
    for (const s of existing) {
      const set = usedInClosure.get(s.closureId) ?? new Set<number>();
      set.add(s.coreAId);
      set.add(s.coreBId);
      usedInClosure.set(s.closureId, set);
    }

    const errors: { row: number; message: string }[] = [];
    const toCreate: Prisma.SpliceCreateManyInput[] = [];
    const coreIds = new Set<number>();

    records.forEach((r, index) => {
      const row = index + 2; // baris 1 = header
      const fail = (message: string) => {
        errors.push({ row, message });
      };

      const closure = closureByCode.get(r.closure_code ?? '');
      if (!closure) return fail(`Closure "${r.closure_code}" tidak ditemukan`);

      const sides: {
        cableCode: string;
        tube: number | null;
        core: number | null;
      }[] = [
        {
          cableCode: r.cable_a ?? '',
          tube: this.toInt(r.tube_a),
          core: this.toInt(r.core_a),
        },
        {
          cableCode: r.cable_b ?? '',
          tube: this.toInt(r.tube_b),
          core: this.toInt(r.core_b),
        },
      ];

      const resolved: { id: number; label: string }[] = [];
      for (const side of sides) {
        const cable = cableByCode.get(side.cableCode);
        if (!cable) return fail(`Kabel "${side.cableCode}" tidak ditemukan`);
        if (side.tube === null || side.core === null) {
          return fail(
            `Nomor tube/core untuk kabel ${side.cableCode} harus berupa angka`,
          );
        }
        if (!cable.ends.some((e) => e.closureId === closure.id)) {
          return fail(
            `Kabel ${cable.code} tidak berujung di closure ${closure.code}`,
          );
        }
        const core = cable.tubes
          .find((t) => t.tubeNumber === side.tube)
          ?.cores.find((c) => c.coreNumber === side.core);
        const label = `${cable.code} / tube ${side.tube} / core ${side.core}`;
        if (!core) return fail(`Core tidak ditemukan: ${label}`);
        if (core.status === 'DAMAGED')
          return fail(`Core ${label} berstatus DAMAGED`);
        resolved.push({ id: core.id, label });
      }

      const [a, b] = resolved;
      if (a.id === b.id) return fail('Core A dan core B tidak boleh sama');

      const used = usedInClosure.get(closure.id) ?? new Set<number>();
      for (const c of resolved) {
        if (used.has(c.id)) {
          return fail(
            `Core ${c.label} sudah punya sambungan di closure ${closure.code}`,
          );
        }
      }

      const typeRaw = (r.splice_type || 'FUSION').toUpperCase();
      if (!Object.values(SpliceType).includes(typeRaw as SpliceType)) {
        return fail(
          `splice_type "${r.splice_type}" tidak valid (FUSION atau MECHANICAL)`,
        );
      }

      let lossDb: number | undefined;
      if (r.loss_db && r.loss_db.trim() !== '') {
        lossDb = Number(r.loss_db.replace(',', '.'));
        if (Number.isNaN(lossDb) || lossDb < 0)
          return fail(`loss_db "${r.loss_db}" tidak valid`);
      }

      let trayNo: number | undefined;
      if (r.tray_no && r.tray_no.trim() !== '') {
        const t = this.toInt(r.tray_no);
        if (t === null || t < 1)
          return fail(`tray_no "${r.tray_no}" tidak valid`);
        trayNo = t;
      }

      used.add(a.id);
      used.add(b.id);
      usedInClosure.set(closure.id, used);
      coreIds.add(a.id);
      coreIds.add(b.id);

      toCreate.push({
        closureId: closure.id,
        coreAId: a.id,
        coreBId: b.id,
        spliceType: typeRaw as SpliceType,
        lossDb,
        trayNo,
        note: r.note || undefined,
      });
    });

    if (errors.length > 0) {
      throw new BadRequestException({
        message: `Import dibatalkan: ${errors.length} baris bermasalah. Tidak ada data yang disimpan.`,
        errors: errors.slice(0, MAX_ERRORS_RETURNED),
      });
    }

    if (dryRun) {
      return {
        dryRun: true,
        totalRows: records.length,
        validRows: toCreate.length,
      };
    }

    await this.prisma.$transaction([
      this.prisma.splice.createMany({ data: toCreate }),
      this.prisma.core.updateMany({
        where: {
          id: { in: [...coreIds] },
          status: { in: ['FREE', 'RESERVED'] },
        },
        data: { status: 'USED' },
      }),
    ]);

    return { dryRun: false, imported: toCreate.length };
  }
}
