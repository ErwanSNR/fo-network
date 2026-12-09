import {
  cables,
  clientCoreConnections,
  clients,
  closures,
  coreConnections,
  cores,
  tracePaths,
} from "@/mocks/network";
import type { VerificationStatus } from "@/types/frontend";

export function findRecordedTracePath(endpointId: string, coreId: string) {
  return tracePaths.find(
    (path) => path.steps.includes(endpointId) && path.steps.includes(coreId),
  );
}

export type TraceStep = {
  id: string;
  kind: string;
  title: string;
  subtitle: string;
  verification: VerificationStatus | null;
};

export function makeTraceStep(id: string): TraceStep {
  const client = clients.find((item) => item.id === id);
  if (client) {
    return {
      id,
      kind: "Client",
      title: client.name,
      subtitle: `${client.id} · ${client.location}`,
      verification: null,
    };
  }

  const clientLink = clientCoreConnections.find((item) => item.id === id);
  if (clientLink) {
    return {
      id,
      kind: "Client-core association",
      title: `${clientLink.clientId} → ${clientLink.coreId}`,
      subtitle: `Association record ${clientLink.id}`,
      verification: clientLink.verificationStatus,
    };
  }

  const core = cores.find((item) => item.id === id);
  if (core) {
    return {
      id,
      kind: "Core",
      title: `${core.cableId} · Tube ${core.tubeNumber} · Core ${core.coreNumber}`,
      subtitle: `${core.id} · ${core.allocationStatus} · ${core.operationalStatus}`,
      verification: core.verificationStatus,
    };
  }

  const cable = cables.find((item) => item.id === id);
  if (cable) {
    return {
      id,
      kind: "Cable",
      title: cable.name,
      subtitle: `${cable.id} · ${cable.startPoint} to ${cable.endPoint}`,
      verification: null,
    };
  }

  const splice = coreConnections.find((item) => item.id === id);
  if (splice) {
    return {
      id,
      kind: "Core splice",
      title: `${splice.fromCoreId} ↔ ${splice.toCoreId}`,
      subtitle: `Explicit connection record ${splice.id} · ${splice.closureId}`,
      verification: splice.verificationStatus,
    };
  }

  const closure = closures.find((item) => item.id === id);
  if (closure) {
    return {
      id,
      kind: "Closure",
      title: closure.name,
      subtitle: `${closure.id} · ${closure.location}`,
      verification: null,
    };
  }

  return {
    id,
    kind: "Unknown",
    title: id,
    subtitle: "No object details found for this recorded step.",
    verification: null,
  };
}

export function traceVerificationLabel(
  status: VerificationStatus | null,
): VerificationStatus | "Not recorded" {
  return status ?? "Not recorded";
}
