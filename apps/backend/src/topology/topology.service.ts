import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CoreStatusKey, buildTopology } from './topology-builder';
import { TopologyQueryDto } from './dto/topology-query.dto';

@Injectable()
export class TopologyService {
  constructor(private readonly prisma: PrismaService) {}

  async build(q: TopologyQueryDto) {
    const mode = q.mode ?? 'NETWORK';
    const includeClients = q.includeClients ?? true;

    const [sites, closures, clients, cables, tubes, coreGroups] = await Promise.all([
      this.prisma.site.findMany({
        select: { id: true, name: true, type: true, address: true, latitude: true, longitude: true },
      }),
      this.prisma.closure.findMany({
        select: {
          id: true,
          code: true,
          name: true,
          siteId: true,
          latitude: true,
          longitude: true,
          _count: { select: { splices: true } },
        },
      }),
      includeClients
        ? this.prisma.client.findMany({
            select: { id: true, name: true, status: true, siteId: true },
          })
        : Promise.resolve([] as { id: number; name: string; status: string; siteId: number }[]),
      this.prisma.cable.findMany({
        select: {
          id: true,
          code: true,
          name: true,
          cableType: true,
          lengthM: true,
          coreCount: true,
          ends: { select: { endLabel: true, siteId: true, closureId: true } },
        },
      }),
      this.prisma.tube.findMany({ select: { id: true, cableId: true } }),
      this.prisma.core.groupBy({ by: ['tubeId', 'status'], _count: { _all: true } }),
    ]);

    // Hitung jumlah core per status untuk tiap kabel
    const tubeToCable = new Map(tubes.map((t) => [t.id, t.cableId]));
    const statsByCable = new Map<number, Record<CoreStatusKey, number>>();
    for (const g of coreGroups) {
      const cableId = tubeToCable.get(g.tubeId);
      if (cableId === undefined) continue;
      const s = statsByCable.get(cableId) ?? { FREE: 0, USED: 0, RESERVED: 0, DAMAGED: 0 };
      s[g.status] += g._count._all;
      statsByCable.set(cableId, s);
    }

    return buildTopology(
      {
        sites,
        closures: closures.map(({ _count, ...c }) => ({ ...c, spliceCount: _count.splices })),
        clients,
        cables: cables.map((c) => ({
          ...c,
          coreStats: statsByCable.get(c.id) ?? { FREE: 0, USED: 0, RESERVED: 0, DAMAGED: 0 },
        })),
      },
      mode,
      includeClients,
    );
  }
}