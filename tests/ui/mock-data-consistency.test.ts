import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cables,
  clientCoreConnections,
  clients,
  closures,
  coreAllocationSummary,
  coreConnections,
  cores,
  totalCoreCapacity,
  tracePaths,
} from "@/mocks/network";
import { findRecordedTracePath } from "@/features/network/trace-steps";

test("dashboard summaries derive from cable and listed core records", () => {
  assert.equal(
    totalCoreCapacity,
    cables.reduce((total, cable) => total + cable.coreCount, 0),
  );
  assert.equal(coreAllocationSummary.totalCoreRecords, cores.length);
  assert.equal(
    coreAllocationSummary.used,
    cores.filter((core) => core.allocationStatus === "Used").length,
  );
  assert.equal(
    coreAllocationSummary.available,
    cores.filter((core) => core.allocationStatus === "Available").length,
  );
  assert.equal(
    coreAllocationSummary.reserved,
    cores.filter((core) => core.allocationStatus === "Reserved").length,
  );
  assert.equal(
    coreAllocationSummary.used +
      coreAllocationSummary.available +
      coreAllocationSummary.reserved,
    coreAllocationSummary.totalCoreRecords,
  );
});

test("inventory relationships only reference existing records", () => {
  const cableById = new Map(cables.map((cable) => [cable.id, cable]));
  const coreIds = new Set(cores.map((core) => core.id));
  const clientIds = new Set(clients.map((client) => client.id));
  const closureById = new Map(closures.map((closure) => [closure.id, closure]));

  for (const core of cores) {
    const cable = cableById.get(core.cableId);
    assert.ok(cable, `Core ${core.id} references an existing cable`);
    assert.ok(core.tubeNumber > 0 && core.tubeNumber <= cable.tubeCount);
  }

  for (const closure of closures) {
    for (const cableId of closure.cableIds) {
      assert.ok(cableById.has(cableId), `Closure ${closure.id} references an existing cable`);
    }
  }

  for (const connection of coreConnections) {
    const from = cores.find((core) => core.id === connection.fromCoreId);
    const to = cores.find((core) => core.id === connection.toCoreId);
    const closure = closureById.get(connection.closureId);
    assert.ok(from && to, `Splice ${connection.id} references existing cores`);
    assert.ok(closure, `Splice ${connection.id} references an existing closure`);
    assert.ok(closure.cableIds.includes(from.cableId));
    assert.ok(closure.cableIds.includes(to.cableId));
  }

  for (const association of clientCoreConnections) {
    assert.ok(clientIds.has(association.clientId));
    assert.ok(coreIds.has(association.coreId));
  }
});

test("trace paths are composed of explicit records and unsupported pairs stay unknown", () => {
  const knownIds = new Set([
    ...cables.map((record) => record.id),
    ...clients.map((record) => record.id),
    ...closures.map((record) => record.id),
    ...cores.map((record) => record.id),
    ...clientCoreConnections.map((record) => record.id),
    ...coreConnections.map((record) => record.id),
  ]);

  for (const path of tracePaths) {
    for (const step of path.steps) {
      assert.ok(knownIds.has(step), `Trace step ${step} references a known record`);
    }

    const clientCoreRecord = clientCoreConnections.find(
      (record) =>
        record.clientId === path.clientId && record.coreId === path.coreId,
    );
    assert.ok(clientCoreRecord);
    assert.ok(path.steps.includes(clientCoreRecord.id));

    for (const core of cores.filter((record) => path.steps.includes(record.id))) {
      assert.ok(path.steps.includes(core.cableId));
    }

    for (const association of clientCoreConnections.filter((record) =>
      path.steps.includes(record.id),
    )) {
      assert.ok(path.steps.includes(association.clientId));
      assert.ok(path.steps.includes(association.coreId));
    }

    for (const splice of coreConnections.filter((record) =>
      path.steps.includes(record.id),
    )) {
      assert.ok(path.steps.includes(splice.fromCoreId));
      assert.ok(path.steps.includes(splice.toCoreId));
      assert.ok(path.steps.includes(splice.closureId));
    }
  }

  assert.ok(findRecordedTracePath("CLT-001", "CORE-001"));
  assert.equal(findRecordedTracePath("CLT-001", "CORE-007"), undefined);
  assert.equal(findRecordedTracePath("CLT-002", "CORE-004"), undefined);
});
