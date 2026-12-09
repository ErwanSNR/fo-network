import type {
  BackendCable,
  BackendCableEnd,
} from "@/lib/api/backend-contract";

export type CableSortField =
  | "id"
  | "code"
  | "name"
  | "cableType"
  | "coreCount"
  | "tubeCount"
  | "lengthM";

export function formatCableEnd(end: BackendCableEnd): string {
  if (end.site && end.closure) {
    return `${end.site.name} (${end.site.type}) · ${end.closure.code} — ${end.closure.name}`;
  }
  if (end.site) {
    return `${end.site.name} (${end.site.type})`;
  }
  if (end.closure) {
    return `${end.closure.code} — ${end.closure.name}`;
  }
  return "No endpoint reference";
}

export function sortCables(
  cables: BackendCable[],
  field: CableSortField,
  direction: "asc" | "desc",
): BackendCable[] {
  const multiplier = direction === "asc" ? 1 : -1;

  return [...cables].sort((left, right) => {
    const leftValue = left[field];
    const rightValue = right[field];

    if (leftValue === null || rightValue === null) {
      if (leftValue === rightValue) return 0;
      return leftValue === null ? 1 : -1;
    }

    const order =
      typeof leftValue === "number" && typeof rightValue === "number"
        ? leftValue - rightValue
        : String(leftValue).localeCompare(String(rightValue));
    return order * multiplier;
  });
}
