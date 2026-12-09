import { CableType, PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { fiberColor } from '../src/cables/fiber-colors';

const prisma = new PrismaClient();

interface End {
  siteId?: number;
  closureId?: number;
}

async function createCable(opts: {
  code: string;
  name: string;
  cableType: CableType;
  tubeCount: number;
  coresPerTube: number;
  lengthM: number;
  endA: End;
  endB: End;
}) {
  return prisma.cable.create({
    data: {
      code: opts.code,
      name: opts.name,
      cableType: opts.cableType,
      tubeCount: opts.tubeCount,
      coreCount: opts.tubeCount * opts.coresPerTube,
      lengthM: opts.lengthM,
      installedAt: new Date('2026-01-15T00:00:00.000Z'),
      ends: {
        create: [
          { endLabel: 'A', siteId: opts.endA.siteId, closureId: opts.endA.closureId },
          { endLabel: 'B', siteId: opts.endB.siteId, closureId: opts.endB.closureId },
        ],
      },
      tubes: {
        create: Array.from({ length: opts.tubeCount }, (_, t) => ({
          tubeNumber: t + 1,
          color: fiberColor(t + 1),
          coreCapacity: opts.coresPerTube,
          cores: {
            create: Array.from({ length: opts.coresPerTube }, (_, c) => ({
              coreNumber: c + 1,
              color: fiberColor(c + 1),
            })),
          },
        })),
      },
    },
    include: { tubes: { include: { cores: true } } },
  });
}

type CableWithCores = Awaited<ReturnType<typeof createCable>>;

function coreId(cable: CableWithCores, tube: number, core: number): number {
  const found = cable.tubes
    .find((t) => t.tubeNumber === tube)
    ?.cores.find((c) => c.coreNumber === core);
  if (!found) throw new Error(`Core tidak ditemukan: ${cable.code} tube ${tube} core ${core}`);
  return found.id;
}

async function splice(
  closureId: number,
  coreAId: number,
  coreBId: number,
  lossDb: number,
  trayNo: number,
) {
  await prisma.$transaction([
    prisma.splice.create({
      data: {
        closureId,
        coreAId,
        coreBId,
        spliceType: 'FUSION',
        lossDb,
        trayNo,
        splicedAt: new Date('2026-01-20T00:00:00.000Z'),
      },
    }),
    prisma.core.updateMany({
      where: { id: { in: [coreAId, coreBId] } },
      data: { status: 'USED' },
    }),
  ]);
}

async function main() {
  if ((await prisma.site.count()) > 0) {
    console.log('Seed dibatalkan: database sudah berisi data site. Kosongkan database dulu jika ingin seed ulang.');
    return;
  }

  // Akun uji (HANYA untuk development, jangan dipakai di production)
  const passwordHash = await bcrypt.hash('password123', 10);
  for (const u of [
    { name: 'Editor Contoh', email: 'editor@fonetwork.local', role: 'EDITOR' as const },
    { name: 'Viewer Contoh', email: 'viewer@fonetwork.local', role: 'VIEWER' as const },
  ]) {
    await prisma.appUser.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, passwordHash },
    });
  }

  // Koordinat di bawah ini hanya contoh, bukan lokasi sebenarnya
  const hotel = await prisma.site.create({
    data: { name: 'Hotel Trio', type: 'BUILDING', address: 'Jl. Contoh No. 1', latitude: -7.978, longitude: 112.633 },
  });
  const kantor = await prisma.site.create({
    data: { name: 'Kantor Pusat', type: 'BUILDING', address: 'Jl. Contoh No. 2', latitude: -7.9666, longitude: 112.6326 },
  });
  const pop = await prisma.site.create({
    data: { name: 'POP Utama', type: 'POP', address: 'Jl. Contoh No. 3', latitude: -7.95, longitude: 112.615 },
  });

  const cl1 = await prisma.closure.create({
    data: { code: 'CL-001', name: 'Closure Jl. Merdeka', closureType: 'DOME', latitude: -7.974, longitude: 112.631 },
  });
  const cl2 = await prisma.closure.create({
    data: { code: 'CL-002', name: 'Closure Jl. Sudirman', closureType: 'DOME', latitude: -7.97, longitude: 112.632 },
  });

  const k1 = await createCable({
    code: 'KBL-001', name: 'Hotel Trio - CL-001', cableType: 'UNDERGROUND',
    tubeCount: 2, coresPerTube: 12, lengthM: 800,
    endA: { siteId: hotel.id }, endB: { closureId: cl1.id },
  });
  const k2 = await createCable({
    code: 'KBL-002', name: 'CL-001 - CL-002', cableType: 'AERIAL',
    tubeCount: 2, coresPerTube: 12, lengthM: 2500,
    endA: { closureId: cl1.id }, endB: { closureId: cl2.id },
  });
  const k3 = await createCable({
    code: 'KBL-003', name: 'CL-002 - Kantor Pusat', cableType: 'UNDERGROUND',
    tubeCount: 2, coresPerTube: 12, lengthM: 1200,
    endA: { closureId: cl2.id }, endB: { siteId: kantor.id },
  });
  const k4 = await createCable({
    code: 'KBL-004', name: 'POP Utama - CL-001', cableType: 'UNDERGROUND',
    tubeCount: 4, coresPerTube: 12, lengthM: 3000,
    endA: { siteId: pop.id }, endB: { closureId: cl1.id },
  });

  // Hotel Trio -> Kantor Pusat: KBL-001 -> KBL-002 -> KBL-003 (lewat CL-001 dan CL-002)
  await splice(cl1.id, coreId(k1, 1, 1), coreId(k2, 1, 1), 0.05, 1);
  await splice(cl2.id, coreId(k2, 1, 1), coreId(k3, 1, 1), 0.06, 1);
  // Hotel Trio -> POP Utama: KBL-001 -> KBL-004 (lewat CL-001)
  await splice(cl1.id, coreId(k1, 1, 2), coreId(k4, 1, 1), 0.04, 1);

  // Contoh core rusak
  await prisma.core.update({ where: { id: coreId(k3, 2, 12) }, data: { status: 'DAMAGED' } });

  const clientHotel = await prisma.client.create({ data: { siteId: hotel.id, name: 'Hotel Trio' } });
  await prisma.client.create({ data: { siteId: kantor.id, name: 'Kantor Pusat' } });
  await prisma.client.create({ data: { siteId: kantor.id, name: 'PT Mitra Jaya' } });

  await prisma.circuit.create({
    data: { name: 'Hotel Trio - Kantor Pusat', siteAId: hotel.id, siteBId: kantor.id, clientId: clientHotel.id },
  });
  await prisma.circuit.create({
    data: { name: 'Hotel Trio - POP Utama', siteAId: hotel.id, siteBId: pop.id, clientId: clientHotel.id },
  });

  console.log('Seed selesai.');
  console.log(`  Site: Hotel Trio (id ${hotel.id}), Kantor Pusat (id ${kantor.id}), POP Utama (id ${pop.id})`);
  console.log('  Akun uji: editor@fonetwork.local dan viewer@fonetwork.local, password: password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());