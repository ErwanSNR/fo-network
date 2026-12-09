export type TopologyMode = 'NETWORK' | 'OBJECT';
export type CoreStatusKey = 'FREE' | 'USED' | 'RESERVED' | 'DAMAGED';

export interface TopologyData {
  sites: {
    id: number;
    name: string;
    type: string;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
  }[];
  closures: {
    id: number;
    code: string;
    name: string;
    siteId: number | null;
    latitude: number | null;
    longitude: number | null;
    spliceCount: number;
  }[];
  clients: { id: number; name: string; status: string; siteId: number }[];
  cables: {
    id: number;
    code: string;
    name: string;
    cableType: string;
    lengthM: number | null;
    coreCount: number;
    coreStats: Record<CoreStatusKey, number>;
    ends: { endLabel: 'A' | 'B'; siteId: number | null; closureId: number | null }[];
  }[];
}

export interface TopologyNode {
  id: string;
  type: 'SITE' | 'CLOSURE' | 'CLIENT' | 'CABLE';
  label: string;
  position: { lat: number; lng: number } | null;
  data: Record<string, unknown>;
}

export interface TopologyEdge {
  id: string;
  type: 'CABLE' | 'CABLE_END' | 'CLIENT_LINK' | 'LOCATED_IN';
  source: string;
  target: string;
  label?: string;
  data: Record<string, unknown>;
}

export interface Topology {
  mode: TopologyMode;
  nodes: TopologyNode[];
  edges: TopologyEdge[];
  stats: { nodes: number; edges: number };
  warnings: string[];
}

const siteNodeId = (id: number) => `site-${id}`;
const closureNodeId = (id: number) => `closure-${id}`;
const clientNodeId = (id: number) => `client-${id}`;
const cableNodeId = (id: number) => `cable-${id}`;

const position = (lat: number | null, lng: number | null) =>
  lat != null && lng != null ? { lat, lng } : null;

export function buildTopology(
  data: TopologyData,
  mode: TopologyMode,
  includeClients: boolean,
): Topology {
  const nodes: TopologyNode[] = [];
  const edges: TopologyEdge[] = [];
  const warnings: string[] = [];
  const nodeIds = new Set<string>();

  const addNode = (node: TopologyNode) => {
    nodes.push(node);
    nodeIds.add(node.id);
  };

  for (const s of data.sites) {
    addNode({
      id: siteNodeId(s.id),
      type: 'SITE',
      label: s.name,
      position: position(s.latitude, s.longitude),
      data: { id: s.id, name: s.name, siteType: s.type, address: s.address },
    });
  }

  for (const c of data.closures) {
    addNode({
      id: closureNodeId(c.id),
      type: 'CLOSURE',
      label: c.code,
      position: position(c.latitude, c.longitude),
      data: { id: c.id, code: c.code, name: c.name, siteId: c.siteId, spliceCount: c.spliceCount },
    });
  }

  const clients = includeClients ? data.clients : [];
  for (const cl of clients) {
    addNode({
      id: clientNodeId(cl.id),
      type: 'CLIENT',
      label: cl.name,
      position: null,
      data: { id: cl.id, name: cl.name, status: cl.status, siteId: cl.siteId },
    });
  }

  const cableData = (c: TopologyData['cables'][number]) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    cableType: c.cableType,
    lengthM: c.lengthM,
    coreCount: c.coreCount,
    usedCores: c.coreStats.USED,
    freeCores: c.coreStats.FREE,
    reservedCores: c.coreStats.RESERVED,
    damagedCores: c.coreStats.DAMAGED,
  });

  const endNodeId = (end?: { siteId: number | null; closureId: number | null }) => {
    if (!end) return null;
    if (end.siteId != null) return siteNodeId(end.siteId);
    if (end.closureId != null) return closureNodeId(end.closureId);
    return null;
  };

  if (mode === 'OBJECT') {
    for (const c of data.cables) {
      addNode({
        id: cableNodeId(c.id),
        type: 'CABLE',
        label: c.code,
        position: null,
        data: cableData(c),
      });
    }
  }

  for (const c of data.cables) {
    const endA = c.ends.find((e) => e.endLabel === 'A');
    const endB = c.ends.find((e) => e.endLabel === 'B');
    const a = endNodeId(endA);
    const b = endNodeId(endB);

    if (mode === 'NETWORK') {
      if (!a || !b || !nodeIds.has(a) || !nodeIds.has(b)) {
        warnings.push(`Kabel ${c.code} dilewati: salah satu ujungnya tidak ditemukan`);
        continue;
      }
      edges.push({
        id: cableNodeId(c.id),
        type: 'CABLE',
        source: a,
        target: b,
        label: c.code,
        data: { ...cableData(c), endA: a, endB: b },
      });
    } else {
      for (const [label, target] of [['A', a], ['B', b]] as const) {
        if (!target || !nodeIds.has(target)) {
          warnings.push(`Kabel ${c.code} ujung ${label} dilewati: site/closure tidak ditemukan`);
          continue;
        }
        edges.push({
          id: `cable-end-${c.id}-${label}`,
          type: 'CABLE_END',
          source: cableNodeId(c.id),
          target,
          label,
          data: { cableId: c.id, endLabel: label },
        });
      }
    }
  }

  for (const cl of clients) {
    const target = siteNodeId(cl.siteId);
    if (!nodeIds.has(target)) {
      warnings.push(`Client ${cl.name} dilewati: site tidak ditemukan`);
      continue;
    }
    edges.push({
      id: `client-link-${cl.id}`,
      type: 'CLIENT_LINK',
      source: clientNodeId(cl.id),
      target,
      data: { clientId: cl.id },
    });
  }

  for (const c of data.closures) {
    if (c.siteId == null) continue;
    const target = siteNodeId(c.siteId);
    if (!nodeIds.has(target)) continue;
    edges.push({
      id: `closure-site-${c.id}`,
      type: 'LOCATED_IN',
      source: closureNodeId(c.id),
      target,
      data: { closureId: c.id },
    });
  }

  return { mode, nodes, edges, stats: { nodes: nodes.length, edges: edges.length }, warnings };
}