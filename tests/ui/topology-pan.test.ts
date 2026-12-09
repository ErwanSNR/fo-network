import assert from "node:assert/strict";
import { test } from "node:test";
import { shouldStartTopologyPan } from "@/features/network/topology-pan";

function targetWithClosest(result: unknown): EventTarget {
  return Object.assign(new EventTarget(), {
    closest: (selector: string) => {
      assert.equal(selector, "[data-topology-node]");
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
