type ClosestTarget = {
  closest: (selector: string) => unknown;
};

function hasClosest(target: EventTarget): target is EventTarget & ClosestTarget {
  return "closest" in target && typeof target.closest === "function";
}

export function shouldStartTopologyPan(target: EventTarget | null): boolean {
  if (target === null || !hasClosest(target)) {
    return true;
  }

  return target.closest("[data-topology-node], [data-topology-edge]") === null;
}
