import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NetworkGraph, TracePath } from './network-graph';
import { TraceImpactQueryDto, TraceSitesQueryDto } from './dto/trace-query.dto';
import { describePath } from './path-description';

@Injectable()
export class TraceService {
  constructor(private readonly prisma: PrismaService) {}

  // Seluruh jaringan dimuat ke memori per request lalu ditelusuri di sana.
  // Cukup untuk skala jaringan satu perusahaan; kalau nanti terasa lambat, tambahkan cache.
  private async loadGraph(): Promise<NetworkGraph> {
    const [sites, closures, cables, tubes, cores, splices] = await Promise.all([
      this.prisma.site.findMany({ select: { id: true, name: true, type: true } }),
      this.prisma.closure.findMany({ select: { id: true, code: true, name: true } }),
      this.prisma.cable.findMany({
        select: {
          id: true,
          code: true,
          name: true,
          lengthM: true,
          ends: { select: { endLabel: true, siteId: true, closureId: true } },
        },
      }),
      this.prisma.tube.findMany({
        select: { id: true, cableId: true, tubeNumber: true, color: true },
      }),
      this.prisma.core.findMany({
        select: { id: true, tubeId: true, coreNumber: true, color: true, status: true },
      }),
      this.prisma.splice.findMany({
        select: {
          id: true,
          closureId: true,
          coreAId: true,
          coreBId: true,
          spliceType: true,
          lossDb: true,
          trayNo: true,
        },
      }),
    ]);
    return new NetworkGraph({ sites, closures, cables, tubes, cores, splices });
  }

  // Trace dari satu site ke site lain. Arah sebaliknya cukup menukar from dan to.
  async traceBetweenSites(q: TraceSitesQueryDto) {
    if (q.fromSiteId === q.toSiteId) {
      throw new BadRequestException('Site asal dan tujuan tidak boleh sama');
    }
    const graph = await this.loadGraph();
    const from = graph.getSite(q.fromSiteId);
    const to = graph.getSite(q.toSiteId);
    if (!from) throw new NotFoundException(`Site asal ID ${q.fromSiteId} tidak ditemukan`);
    if (!to) throw new NotFoundException(`Site tujuan ID ${q.toSiteId} tidak ditemukan`);

    const { paths, others } = graph.traceBetweenSites(q.fromSiteId, q.toSiteId);

    const filtered = q.onlyInUse ? paths.filter((p) => p.summary.inUse) : paths;
    filtered.sort(
      (a, b) =>
        Number(b.summary.inUse) - Number(a.summary.inUse) ||
        a.summary.hopCount - b.summary.hopCount ||
        a.summary.coreIds[0] - b.summary.coreIds[0],
    );

    const limit = q.limit ?? 200;
    return {
      from,
      to,
      totalPaths: filtered.length,
      returnedPaths: Math.min(filtered.length, limit),
          paths: filtered.slice(0, limit).map((p) => ({ ...p, ...describePath(p) })),
      // Core lain dari site asal yang berakhir di tempat lain (membantu menemukan sambungan yang putus)
      otherOutcomes: others,
    };
  }

 async traceCircuit(circuitId: number, onlyInUse?: boolean) {
    const circuit = await this.prisma.circuit.findUnique({
      where: { id: circuitId },
      select: { id: true, name: true, siteAId: true, siteBId: true },
    });
    if (!circuit) throw new NotFoundException(`Circuit dengan ID ${circuitId} tidak ditemukan`);

    const result = await this.traceBetweenSites({
      fromSiteId: circuit.siteAId,
      toSiteId: circuit.siteBId,
      onlyInUse,
    });
    return { circuit: { id: circuit.id, name: circuit.name }, ...result };
  }

  // Jalur lengkap satu core dari ujung ke ujung
  async traceCore(coreId: number) {
    const graph = await this.loadGraph();
    const path = graph.tracePath(coreId);
    if (!path) throw new NotFoundException(`Core dengan ID ${coreId} tidak ditemukan`);
    return { ...path, ...describePath(path) };
  }

  // Analisis dampak: jalur dan client apa saja yang terkena kalau satu titik terganggu
  async impact(q: TraceImpactQueryDto) {
    const graph = await this.loadGraph();

    let target: { type: string; id: number; code?: string; name: string };
    let paths: TracePath[];

    if (q.type === 'CABLE') {
      const cable = graph.getCable(q.id);
      if (!cable) throw new NotFoundException(`Kabel ID ${q.id} tidak ditemukan`);
      target = { type: 'CABLE', id: cable.id, code: cable.code, name: cable.name };
      paths = graph.impactOfCable(q.id);
    } else if (q.type === 'CLOSURE') {
      const closure = graph.getClosure(q.id);
      if (!closure) throw new NotFoundException(`Closure ID ${q.id} tidak ditemukan`);
      target = { type: 'CLOSURE', id: closure.id, code: closure.code, name: closure.name };
      paths = graph.impactOfClosure(q.id);
    } else {
      const site = graph.getSite(q.id);
      if (!site) throw new NotFoundException(`Site ID ${q.id} tidak ditemukan`);
      target = { type: 'SITE', id: site.id, name: site.name };
      paths = graph.impactOfSite(q.id);
    }

    // Kumpulkan site di ujung tiap jalur, dan pasangan site untuk mencocokkan circuit
    const siteCounts = new Map<number, number>();
    const pairKeys = new Set<string>();
    for (const p of paths) {
      const a = p.start.type === 'SITE' ? p.start.location : null;
      const b = p.end.type === 'SITE' ? p.end.location : null;
      for (const s of [a, b]) {
        if (s) siteCounts.set(s.id, (siteCounts.get(s.id) ?? 0) + 1);
      }
      if (a && b) pairKeys.add([a.id, b.id].sort((x, y) => x - y).join('-'));
    }
    const siteIds = [...siteCounts.keys()];

    const [siteRows, clients, circuitRows] = await Promise.all([
      this.prisma.site.findMany({
        where: { id: { in: siteIds } },
        select: { id: true, name: true, type: true },
      }),
      this.prisma.client.findMany({
        where: { siteId: { in: siteIds } },
        select: { id: true, name: true, status: true, siteId: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.circuit.findMany({
        where: { siteAId: { in: siteIds }, siteBId: { in: siteIds } },
        include: { client: { select: { id: true, name: true } } },
      }),
    ]);

    // Hanya circuit yang kedua ujungnya persis sama dengan ujung salah satu jalur
    const circuits = circuitRows.filter((c) =>
      pairKeys.has([c.siteAId, c.siteBId].sort((x, y) => x - y).join('-')),
    );

    const sites = siteRows.map((s) => ({
      ...s,
      pathCount: siteCounts.get(s.id) ?? 0,
      clients: clients.filter((c) => c.siteId === s.id).map(({ siteId, ...rest }) => rest),
    }));

    return {
      target,
      summary: {
        affectedPaths: paths.length,
        affectedSites: sites.length,
        affectedClients: clients.length,
        affectedCircuits: circuits.length,
      },
      sites,
      circuits,
       paths: paths.map((p) => {
        const d = describePath(p);
        return {
          start: p.start,
          end: p.end,
          headline: d.headline,
          summary: p.summary,
          ...(q.detail ? { steps: d.steps, hops: p.hops } : {}),
        };
      }),
    };
  }
}