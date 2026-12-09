export type CoreStatus = 'FREE' | 'USED' | 'RESERVED' | 'DAMAGED';
export type EndLabel = 'A' | 'B';

export interface GraphData {
  sites: { id: number; name: string; type: string }[];
  closures: { id: number; code: string; name: string }[];
  cables: {
    id: number;
    code: string;
    name: string;
    lengthM: number | null;
    ends: { endLabel: EndLabel; siteId: number | null; closureId: number | null }[];
  }[];
  tubes: { id: number; cableId: number; tubeNumber: number; color: string }[];
  cores: { id: number; tubeId: number; coreNumber: number; color: string; status: CoreStatus }[];
  splices: {
    id: number;
    closureId: number;
    coreAId: number;
    coreBId: number;
    spliceType: string;
    lossDb: number | null;
    trayNo: number | null;
  }[];
}

export interface Location {
  type: 'SITE' | 'CLOSURE';
  id: number;
  code?: string;
  name: string;
  siteType?: string;
}

export interface SpliceInfo {
  id: number;
  closure: Location;
  spliceType: string;
  lossDb: number | null;
  trayNo: number | null;
}

export interface Hop {
  cable: { id: number; code: string; name: string; lengthM: number | null };
  tube: { number: number; color: string };
  core: { id: number; number: number; color: string; status: CoreStatus };
  from: Location | null;
  to: Location | null;
  /** Sambungan yang menghubungkan hop sebelumnya ke hop ini (null untuk hop pertama) */
  viaSplice: SpliceInfo | null;
}

export type TerminalType = 'SITE' | 'OPEN_END' | 'LOOP' | 'INCONSISTENT' | 'MAX_HOPS';

export interface Terminal {
  type: TerminalType;
  location: Location | null;
  message?: string;
}

export interface WalkResult {
  hops: Hop[];
  terminal: Terminal;
}

export interface PathSummary {
  hopCount: number;
  cables: string[];
  closures: string[];
  spliceCount: number;
  totalLossDb: number;
  lossComplete: boolean;
  totalLengthM: number;
  lengthComplete: boolean;
  inUse: boolean;
  hasDamagedCore: boolean;
  coreIds: number[];
}

export interface TracePath {
  start: Terminal;
  end: Terminal;
  summary: PathSummary;
  hops: Hop[];
}

interface CableNode {
  id: number;
  code: string;
  name: string;
  lengthM: number | null;
  ends: Partial<Record<EndLabel, { siteId: number | null; closureId: number | null }>>;
}

interface CoreNode {
  id: number;
  coreNumber: number;
  color: string;
  status: CoreStatus;
  cableId: number;
  tubeNumber: number;
  tubeColor: string;
}

type SpliceNode = GraphData['splices'][number];

const MAX_HOPS = 100;
const opposite = (l: EndLabel): EndLabel => (l === 'A' ? 'B' : 'A');

/** Membalik urutan hop (arah perjalanan dibalik, posisi sambungan ikut disesuaikan) */
function reverseHops(hops: Hop[]): Hop[] {
  const n = hops.length;
  return hops.map((_, j) => {
    const h = hops[n - 1 - j];
    return { ...h, from: h.to, to: h.from, viaSplice: j === 0 ? null : hops[n - j].viaSplice };
  });
}

export class NetworkGraph {
  private siteById = new Map<number, GraphData['sites'][number]>();
  private closureById = new Map<number, GraphData['closures'][number]>();
  private cableById = new Map<number, CableNode>();
  private coreById = new Map<number, CoreNode>();
  private coresByCable = new Map<number, CoreNode[]>();
  private endsBySite = new Map<number, { cableId: number; label: EndLabel }[]>();
  private spliceByClosureCore = new Map<string, SpliceNode>();
  private splicesByCore = new Map<number, SpliceNode[]>();
  private splicesByClosure = new Map<number, SpliceNode[]>();

  constructor(data: GraphData) {
    for (const s of data.sites) this.siteById.set(s.id, s);
    for (const c of data.closures) this.closureById.set(c.id, c);

    for (const c of data.cables) {
      const node: CableNode = { id: c.id, code: c.code, name: c.name, lengthM: c.lengthM, ends: {} };
      for (const e of c.ends) {
        node.ends[e.endLabel] = { siteId: e.siteId, closureId: e.closureId };
        if (e.siteId != null) {
          const list = this.endsBySite.get(e.siteId) ?? [];
          list.push({ cableId: c.id, label: e.endLabel });
          this.endsBySite.set(e.siteId, list);
        }
      }
      this.cableById.set(c.id, node);
    }

    const tubeById = new Map(data.tubes.map((t) => [t.id, t]));
    for (const core of data.cores) {
      const tube = tubeById.get(core.tubeId);
      if (!tube) continue;
      const node: CoreNode = {
        id: core.id,
        coreNumber: core.coreNumber,
        color: core.color,
        status: core.status,
        cableId: tube.cableId,
        tubeNumber: tube.tubeNumber,
        tubeColor: tube.color,
      };
      this.coreById.set(core.id, node);
      const list = this.coresByCable.get(tube.cableId) ?? [];
      list.push(node);
      this.coresByCable.set(tube.cableId, list);
    }
    for (const list of this.coresByCable.values()) {
      list.sort((a, b) => a.tubeNumber - b.tubeNumber || a.coreNumber - b.coreNumber);
    }

    for (const s of data.splices) {
      this.spliceByClosureCore.set(`${s.closureId}:${s.coreAId}`, s);
      this.spliceByClosureCore.set(`${s.closureId}:${s.coreBId}`, s);
      for (const coreId of [s.coreAId, s.coreBId]) {
        const l = this.splicesByCore.get(coreId) ?? [];
        l.push(s);
        this.splicesByCore.set(coreId, l);
      }
      const byClosure = this.splicesByClosure.get(s.closureId) ?? [];
      byClosure.push(s);
      this.splicesByClosure.set(s.closureId, byClosure);
    }
  }

  // ---------- Lookup ----------
  getSite(id: number): Location | null {
    const s = this.siteById.get(id);
    return s ? { type: 'SITE', id: s.id, name: s.name, siteType: s.type } : null;
  }

  getClosure(id: number): Location | null {
    const c = this.closureById.get(id);
    return c ? { type: 'CLOSURE', id: c.id, code: c.code, name: c.name } : null;
  }

  getCable(id: number): { id: number; code: string; name: string } | null {
    const c = this.cableById.get(id);
    return c ? { id: c.id, code: c.code, name: c.name } : null;
  }

  hasCore(id: number): boolean {
    return this.coreById.has(id);
  }

  private locationOf(end?: { siteId: number | null; closureId: number | null }): Location | null {
    if (!end) return null;
    if (end.siteId != null) return this.getSite(end.siteId);
    if (end.closureId != null) return this.getClosure(end.closureId);
    return null;
  }

  private spliceInfo(s: SpliceNode, closure: Location): SpliceInfo {
    return { id: s.id, closure, spliceType: s.spliceType, lossDb: s.lossDb, trayNo: s.trayNo };
  }

  // ---------- Penelusuran satu core ----------
  /**
   * Menelusuri satu core menuju ujung kabel `toward` ('A' atau 'B'), lalu terus
   * mengikuti sambungan di tiap closure sampai berhenti di site, ujung terbuka
   * (core belum disambung), loop, atau data yang tidak konsisten.
   */
  walk(startCoreId: number, toward: EndLabel): WalkResult {
    const hops: Hop[] = [];
    const visited = new Set<number>();
    let coreId = startCoreId;
    let direction = toward;
    let viaSplice: SpliceInfo | null = null;

    for (;;) {
      if (hops.length >= MAX_HOPS) {
        return {
          hops,
          terminal: { type: 'MAX_HOPS', location: null, message: `Penelusuran dihentikan setelah ${MAX_HOPS} hop` },
        };
      }

      const core = this.coreById.get(coreId);
      const cable = core ? this.cableById.get(core.cableId) : undefined;
      if (!core || !cable) {
        return {
          hops,
          terminal: { type: 'INCONSISTENT', location: null, message: `Core ID ${coreId} tidak ditemukan` },
        };
      }

      const from = this.locationOf(cable.ends[opposite(direction)]);
      const to = this.locationOf(cable.ends[direction]);
      visited.add(coreId);
      hops.push({
        cable: { id: cable.id, code: cable.code, name: cable.name, lengthM: cable.lengthM },
        tube: { number: core.tubeNumber, color: core.tubeColor },
        core: { id: core.id, number: core.coreNumber, color: core.color, status: core.status },
        from,
        to,
        viaSplice,
      });

      if (!to) {
        return {
          hops,
          terminal: {
            type: 'INCONSISTENT',
            location: null,
            message: `Ujung ${direction} kabel ${cable.code} tidak terhubung ke site/closure manapun`,
          },
        };
      }
      if (to.type === 'SITE') return { hops, terminal: { type: 'SITE', location: to } };

      // Sampai di closure: cari sambungan untuk core ini
      const splice = this.spliceByClosureCore.get(`${to.id}:${coreId}`);
      if (!splice) {
        return {
          hops,
          terminal: {
            type: 'OPEN_END',
            location: to,
            message: `Core belum disambung di closure ${to.code ?? to.name}`,
          },
        };
      }

      const partnerId = splice.coreAId === coreId ? splice.coreBId : splice.coreAId;
      if (visited.has(partnerId)) {
        return {
          hops,
          terminal: { type: 'LOOP', location: to, message: 'Jalur kembali ke core yang sudah dilewati' },
        };
      }

      const partner = this.coreById.get(partnerId);
      const partnerCable = partner ? this.cableById.get(partner.cableId) : undefined;
      if (!partner || !partnerCable) {
        return {
          hops,
          terminal: { type: 'INCONSISTENT', location: to, message: `Core ID ${partnerId} pada splice tidak ditemukan` },
        };
      }

      const labelAtClosure = (['A', 'B'] as EndLabel[]).find(
        (l) => partnerCable.ends[l]?.closureId === to.id,
      );
      if (!labelAtClosure) {
        return {
          hops,
          terminal: {
            type: 'INCONSISTENT',
            location: to,
            message: `Kabel ${partnerCable.code} tidak berujung di closure ${to.code ?? to.name}`,
          },
        };
      }

      viaSplice = this.spliceInfo(splice, to);
      coreId = partnerId;
      direction = opposite(labelAtClosure); // keluar dari closure menuju ujung kabel yang satunya
    }
  }

  private buildPath(hops: Hop[], start: Terminal, end: Terminal): TracePath {
    const cables: string[] = [];
    const closures: string[] = [];
    let spliceCount = 0;
    let totalLoss = 0;
    let lossComplete = true;
    let totalLength = 0;
    let lengthComplete = true;
    let hasDamagedCore = false;

    for (const h of hops) {
      if (!cables.includes(h.cable.code)) cables.push(h.cable.code);
      if (h.cable.lengthM == null) lengthComplete = false;
      else totalLength += h.cable.lengthM;
      if (h.core.status === 'DAMAGED') hasDamagedCore = true;
      if (h.viaSplice) {
        spliceCount++;
        closures.push(h.viaSplice.closure.code ?? h.viaSplice.closure.name);
        if (h.viaSplice.lossDb == null) lossComplete = false;
        else totalLoss += h.viaSplice.lossDb;
      }
    }

    return {
      start,
      end,
      hops,
      summary: {
        hopCount: hops.length,
        cables,
        closures,
        spliceCount,
        totalLossDb: Math.round(totalLoss * 1000) / 1000,
        lossComplete,
        totalLengthM: totalLength,
        lengthComplete,
        inUse: hops.length > 0 && hops.every((h) => h.core.status === 'USED'),
        hasDamagedCore,
        coreIds: hops.map((h) => h.core.id),
      },
    };
  }

  /** Jalur lengkap satu core dari ujung ke ujung (kedua arah digabung) */
  tracePath(coreId: number): TracePath | null {
    if (!this.coreById.has(coreId)) return null;
    const a = this.walk(coreId, 'A');
    const b = this.walk(coreId, 'B');
    const hops = [...reverseHops(a.hops), ...b.hops.slice(1)];
    return this.buildPath(hops, a.terminal, b.terminal);
  }

  // ---------- Trace antar site ----------
  traceBetweenSites(fromSiteId: number, toSiteId: number) {
    const start = this.getSite(fromSiteId);
    const startTerminal: Terminal = { type: 'SITE', location: start };
    const paths: TracePath[] = [];
    const others = new Map<string, { terminal: Terminal; coreCount: number }>();

    for (const { cableId, label } of this.endsBySite.get(fromSiteId) ?? []) {
      const direction = opposite(label);
      for (const core of this.coresByCable.get(cableId) ?? []) {
        const r = this.walk(core.id, direction);
        const reached = r.terminal.type === 'SITE' && r.terminal.location?.id === toSiteId;
        if (reached) {
          paths.push(this.buildPath(r.hops, startTerminal, r.terminal));
        } else {
          const key = `${r.terminal.type}:${r.terminal.location?.type ?? '-'}:${r.terminal.location?.id ?? '-'}:${r.terminal.message ?? ''}`;
          const entry = others.get(key);
          if (entry) entry.coreCount++;
          else others.set(key, { terminal: r.terminal, coreCount: 1 });
        }
      }
    }
    return { paths, others: [...others.values()] };
  }

  // ---------- Analisis dampak gangguan ----------
  private isCarrying(coreId: number): boolean {
    const core = this.coreById.get(coreId);
    return !!core && (core.status === 'USED' || (this.splicesByCore.get(coreId)?.length ?? 0) > 0);
  }

  private uniquePaths(coreIds: number[]): TracePath[] {
    const covered = new Set<number>();
    const paths: TracePath[] = [];
    for (const id of coreIds) {
      if (covered.has(id)) continue;
      const path = this.tracePath(id);
      if (!path) continue;
      path.summary.coreIds.forEach((c) => covered.add(c));
      paths.push(path);
    }
    return paths;
  }

  impactOfCable(cableId: number): TracePath[] {
    const ids = (this.coresByCable.get(cableId) ?? []).filter((c) => this.isCarrying(c.id)).map((c) => c.id);
    return this.uniquePaths(ids);
  }

  impactOfClosure(closureId: number): TracePath[] {
    const ids = (this.splicesByClosure.get(closureId) ?? []).map((s) => s.coreAId);
    return this.uniquePaths(ids);
  }

  impactOfSite(siteId: number): TracePath[] {
    const ids: number[] = [];
    for (const { cableId } of this.endsBySite.get(siteId) ?? []) {
      for (const core of this.coresByCable.get(cableId) ?? []) {
        if (this.isCarrying(core.id)) ids.push(core.id);
      }
    }
    return this.uniquePaths(ids);
  }
}