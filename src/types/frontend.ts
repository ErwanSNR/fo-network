export type OperationalStatus = "Normal" | "Disrupted" | "Unknown";
export type AllocationStatus = "Available" | "Used" | "Reserved";
export type VerificationStatus = "Verified" | "Unverified";

export interface CableRecord {
  id: string;
  name: string;
  type: string;
  area: string;
  startPoint: string;
  endPoint: string;
  lengthKm: number;
  tubeCount: number;
  coreCount: number;
  status: OperationalStatus;
}

export interface ClosureRecord {
  id: string;
  name: string;
  area: string;
  location: string;
  type: string;
  status: OperationalStatus;
  cableIds: string[];
}

export interface CoreRecord {
  id: string;
  cableId: string;
  tubeNumber: number;
  coreNumber: number;
  allocationStatus: AllocationStatus;
  operationalStatus: OperationalStatus;
  verificationStatus: VerificationStatus;
  assignment: string;
}

export interface ClientRecord {
  id: string;
  name: string;
  service: string;
  area: string;
  location: string;
  status: OperationalStatus;
}

export interface CoreConnectionRecord {
  id: string;
  fromCoreId: string;
  toCoreId: string;
  closureId: string;
  verificationStatus: VerificationStatus;
}

export interface ClientCoreConnectionRecord {
  id: string;
  clientId: string;
  coreId: string;
  verificationStatus: VerificationStatus;
}

export interface ActivityRecord {
  id: string;
  action: string;
  target: string;
  actor: string;
  occurredAt: string;
  kind: "inventory" | "connection" | "maintenance";
}

export interface TraceEndpoint {
  id: string;
  label: string;
  kind: "Cable" | "Closure" | "Client";
}

export interface TracePathRecord {
  clientId: string;
  coreId: string;
  steps: string[];
  reverseSupported: boolean;
}
