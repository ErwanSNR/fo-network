import type {
  ActivityRecord,
  CableRecord,
  ClientCoreConnectionRecord,
  ClientRecord,
  ClosureRecord,
  CoreConnectionRecord,
  CoreRecord,
  TraceEndpoint,
  TracePathRecord,
} from "@/types/frontend";

// Fictional records for interface demonstrations only.
export const cables: CableRecord[] = [
  {
    id: "CBL-001",
    name: "North Ring Backbone",
    type: "Single-mode",
    area: "North District",
    startPoint: "Central Exchange",
    endPoint: "North Hub",
    lengthKm: 12.4,
    tubeCount: 6,
    coreCount: 48,
    status: "Normal",
  },
  {
    id: "CBL-002",
    name: "Harbor Access Link",
    type: "Single-mode",
    area: "Harbor District",
    startPoint: "Harbor Hub",
    endPoint: "Pier 4",
    lengthKm: 4.8,
    tubeCount: 4,
    coreCount: 24,
    status: "Disrupted",
  },
  {
    id: "CBL-003",
    name: "West Park Feeder",
    type: "Single-mode",
    area: "West District",
    startPoint: "West Exchange",
    endPoint: "Park Cabinet",
    lengthKm: 8.1,
    tubeCount: 6,
    coreCount: 48,
    status: "Normal",
  },
  {
    id: "CBL-004",
    name: "South Campus Spur",
    type: "Single-mode",
    area: "South District",
    startPoint: "South Hub",
    endPoint: "Campus Gate",
    lengthKm: 2.6,
    tubeCount: 2,
    coreCount: 12,
    status: "Unknown",
  },
];

export const closures: ClosureRecord[] = [
  {
    id: "CLS-001",
    name: "North Hub Vault",
    area: "North District",
    location: "North Hub service road, chamber N-04",
    type: "Underground",
    status: "Normal",
    cableIds: ["CBL-001", "CBL-003"],
  },
  {
    id: "CLS-002",
    name: "Pier 4 Handhole",
    area: "Harbor District",
    location: "Pier 4 access lane, handhole H-12",
    type: "Handhole",
    status: "Disrupted",
    cableIds: ["CBL-002"],
  },
  {
    id: "CLS-003",
    name: "West Park Cabinet",
    area: "West District",
    location: "West Park service entrance",
    type: "Cabinet",
    status: "Normal",
    cableIds: ["CBL-003"],
  },
  {
    id: "CLS-004",
    name: "South Campus Entry",
    area: "South District",
    location: "Campus south gate, pole enclosure P-08",
    type: "Pole enclosure",
    status: "Unknown",
    cableIds: ["CBL-004"],
  },
];

export const cores: CoreRecord[] = [
  {
    id: "CORE-001",
    cableId: "CBL-001",
    tubeNumber: 1,
    coreNumber: 1,
    allocationStatus: "Used",
    operationalStatus: "Normal",
    verificationStatus: "Verified",
    assignment: "North Ring customer path",
  },
  {
    id: "CORE-002",
    cableId: "CBL-001",
    tubeNumber: 1,
    coreNumber: 2,
    allocationStatus: "Available",
    operationalStatus: "Normal",
    verificationStatus: "Unverified",
    assignment: "No recorded assignment",
  },
  {
    id: "CORE-003",
    cableId: "CBL-001",
    tubeNumber: 1,
    coreNumber: 3,
    allocationStatus: "Reserved",
    operationalStatus: "Unknown",
    verificationStatus: "Unverified",
    assignment: "Reserved for planned work",
  },
  {
    id: "CORE-004",
    cableId: "CBL-002",
    tubeNumber: 2,
    coreNumber: 7,
    allocationStatus: "Used",
    operationalStatus: "Disrupted",
    verificationStatus: "Verified",
    assignment: "Harbor access service",
  },
  {
    id: "CORE-005",
    cableId: "CBL-003",
    tubeNumber: 3,
    coreNumber: 18,
    allocationStatus: "Used",
    operationalStatus: "Normal",
    verificationStatus: "Verified",
    assignment: "North Ring customer path",
  },
  {
    id: "CORE-006",
    cableId: "CBL-004",
    tubeNumber: 1,
    coreNumber: 4,
    allocationStatus: "Used",
    operationalStatus: "Unknown",
    verificationStatus: "Unverified",
    assignment: "Campus service",
  },
  {
    id: "CORE-007",
    cableId: "CBL-001",
    tubeNumber: 2,
    coreNumber: 1,
    allocationStatus: "Used",
    operationalStatus: "Normal",
    verificationStatus: "Unverified",
    assignment: "Separate client allocation",
  },
];

export const clients: ClientRecord[] = [
  {
    id: "CLT-001",
    name: "Meridian Logistics",
    service: "Business Ethernet - 1 Gbps",
    area: "North District",
    location: "North Logistics Park, building 2",
    status: "Normal",
  },
  {
    id: "CLT-002",
    name: "Harbor View Offices",
    service: "Dedicated Internet - 500 Mbps",
    area: "Harbor District",
    location: "Pier 4, office tower",
    status: "Disrupted",
  },
  {
    id: "CLT-003",
    name: "Westside Medical Center",
    service: "Business Ethernet - 1 Gbps",
    area: "West District",
    location: "West Park medical campus",
    status: "Normal",
  },
  {
    id: "CLT-004",
    name: "South Campus Research",
    service: "Dark fiber - demonstration record",
    area: "South District",
    location: "South Campus, research block",
    status: "Unknown",
  },
];

export const coreConnections: CoreConnectionRecord[] = [
  {
    id: "SPL-001",
    fromCoreId: "CORE-001",
    toCoreId: "CORE-005",
    closureId: "CLS-001",
    verificationStatus: "Verified",
  },
];

export const totalCoreCapacity = cables.reduce(
  (total, cable) => total + cable.coreCount,
  0,
);

export const coreAllocationSummary = cores.reduce(
  (summary, core) => ({
    totalCoreRecords: summary.totalCoreRecords + 1,
    used: summary.used + Number(core.allocationStatus === "Used"),
    available: summary.available + Number(core.allocationStatus === "Available"),
    reserved: summary.reserved + Number(core.allocationStatus === "Reserved"),
  }),
  { totalCoreRecords: 0, used: 0, available: 0, reserved: 0 },
);

export const clientCoreConnections: ClientCoreConnectionRecord[] = [
  {
    id: "CC-001",
    clientId: "CLT-001",
    coreId: "CORE-001",
    verificationStatus: "Verified",
  },
  {
    id: "CC-002",
    clientId: "CLT-001",
    coreId: "CORE-007",
    verificationStatus: "Unverified",
  },
  {
    id: "CC-003",
    clientId: "CLT-003",
    coreId: "CORE-005",
    verificationStatus: "Verified",
  },
  {
    id: "CC-004",
    clientId: "CLT-002",
    coreId: "CORE-004",
    verificationStatus: "Verified",
  },
  {
    id: "CC-005",
    clientId: "CLT-004",
    coreId: "CORE-006",
    verificationStatus: "Unverified",
  },
];

export const tracePaths: TracePathRecord[] = [
  {
    clientId: "CLT-001",
    coreId: "CORE-001",
    steps: [
      "CLT-001",
      "CC-001",
      "CORE-001",
      "CBL-001",
      "SPL-001",
      "CLS-001",
      "CORE-005",
      "CBL-003",
      "CC-003",
      "CLT-003",
    ],
    reverseSupported: true,
  },
];

export const activities: ActivityRecord[] = [
  {
    id: "ACT-001",
    action: "Cable record reviewed",
    target: "North Ring Backbone",
    actor: "N. Pratama",
    occurredAt: "Today, 09:42",
    kind: "inventory",
  },
  {
    id: "ACT-002",
    action: "Closure inspection logged",
    target: "Pier 4 Handhole",
    actor: "S. Wijaya",
    occurredAt: "Today, 08:15",
    kind: "maintenance",
  },
  {
    id: "ACT-003",
    action: "Client association updated",
    target: "Meridian Logistics",
    actor: "A. Putri",
    occurredAt: "Yesterday, 16:30",
    kind: "connection",
  },
  {
    id: "ACT-004",
    action: "Core inventory checked",
    target: "West Park Feeder",
    actor: "R. Santoso",
    occurredAt: "Yesterday, 14:06",
    kind: "inventory",
  },
];

export const traceEndpoints: TraceEndpoint[] = [
  ...cables.map((item) => ({
    id: item.id,
    label: `${item.id} - ${item.name}`,
    kind: "Cable" as const,
  })),
  ...closures.map((item) => ({
    id: item.id,
    label: `${item.id} - ${item.name}`,
    kind: "Closure" as const,
  })),
  ...clients.map((item) => ({
    id: item.id,
    label: `${item.id} - ${item.name}`,
    kind: "Client" as const,
  })),
];
