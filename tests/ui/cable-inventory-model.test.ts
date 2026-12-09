import assert from "node:assert/strict";
import { test } from "node:test";
import type { BackendCable } from "@/lib/api/backend-contract";
import {
  formatCableEnd,
  sortCables,
} from "@/features/inventory/cable-inventory-model";

const baseCable: BackendCable = {
  id: 2,
  code: "KBL-002",
  name: "Second cable",
  cableType: "AERIAL",
  tubeCount: 1,
  coreCount: 12,
  lengthM: null,
  installedAt: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
  ends: [],
};

test("cable sorting uses backend fields and keeps missing lengths last", () => {
  const cables: BackendCable[] = [
    baseCable,
    { ...baseCable, id: 1, code: "KBL-001", lengthM: 600 },
    { ...baseCable, id: 3, code: "KBL-003", lengthM: 1200 },
  ];

  assert.deepEqual(
    sortCables(cables, "lengthM", "asc").map((cable) => cable.id),
    [1, 3, 2],
  );
  assert.deepEqual(
    sortCables(cables, "id", "desc").map((cable) => cable.id),
    [3, 2, 1],
  );
});

test("endpoint labels use actual site or closure data and identify missing references", () => {
  assert.equal(
    formatCableEnd({
      id: 1,
      cableId: 2,
      endLabel: "A",
      siteId: 4,
      closureId: null,
      site: { id: 4, name: "West site", type: "POP" },
      closure: null,
    }),
    "West site (POP)",
  );
  assert.equal(
    formatCableEnd({
      id: 2,
      cableId: 2,
      endLabel: "B",
      siteId: null,
      closureId: null,
      site: null,
      closure: null,
    }),
    "No endpoint reference",
  );
});
