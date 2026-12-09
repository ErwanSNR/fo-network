import assert from "node:assert/strict";
import { test } from "node:test";
import type { BackendTopology } from "@/lib/api/backend-contract";
import { layoutTopologyGraph } from "@/features/network/topology-graph";
import { shouldStartTopologyPan } from "@/features/network/topology-pan";

function targetWithClosest(result: unknown): EventTarget {
  return Object.assign(new EventTarget(), {
    closest: (selector: string) => {
      assert.equal(
        selector,
        "[data-topology-node], [data-topology-edge]",
      );
      return result;
    },
  });
}

test("topology pan starts on the stage and canvas background", () => {
  assert.equal(shouldStartTopologyPan(targetWithClosest(null)), true);
  assert.equal(shouldStartTopologyPan(new EventTarget()), true);
});

test("topology node targets remain reserved for node interaction", () => {
  assert.equal(shouldStartTopologyPan(targetWithClosest({ node: true })), false);
});

test("topology edge targets remain reserved for edge interaction", () => {
  assert.equal(shouldStartTopologyPan(targetWithClosest({ edge: true })), false);
});

test("topology graph layout assigns every node a non-overlapping grid position", () => {
  const nodes = Array.from({ length: 7 }, (_, index) => ({
    id: `site-${index + 1}`,
    type: "SITE" as const,
    label: `Site ${index + 1}`,
    position: null,
    data: {},
  })) satisfies BackendTopology["nodes"];
  const layout = layoutTopologyGraph(nodes);
  const positions = [...layout.positions.values()];

  assert.equal(layout.positions.size, nodes.length);
  assert.equal(new Set(positions.map(({ x, y }) => `${x},${y}`)).size, nodes.length);
  assert.ok(layout.width > 0);
  assert.ok(layout.height > 0);
});
