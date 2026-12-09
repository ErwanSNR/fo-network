import type { BackendTopology } from "@/lib/api/backend-contract";

export const topologyNodeWidth = 190;
export const topologyNodeHeight = 70;

export interface TopologyGraphLayout {
  width: number;
  height: number;
  positions: Map<string, { x: number; y: number }>;
}

export function layoutTopologyGraph(
  nodes: BackendTopology["nodes"],
): TopologyGraphLayout {
  const columns = Math.max(1, Math.ceil(Math.sqrt(nodes.length)));
  const rows = Math.max(1, Math.ceil(nodes.length / columns));
  const horizontalGap = 60;
  const verticalGap = 68;
  const paddingX = 36;
  const paddingY = 32;
  const strideX = topologyNodeWidth + horizontalGap;
  const strideY = topologyNodeHeight + verticalGap;
  const width = Math.max(
    560,
    paddingX * 2 + columns * topologyNodeWidth + (columns - 1) * horizontalGap,
  );
  const height = Math.max(
    350,
    paddingY * 2 + rows * topologyNodeHeight + (rows - 1) * verticalGap,
  );
  const positions = new Map<string, { x: number; y: number }>();

  nodes.forEach((node, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    positions.set(node.id, {
      x: paddingX + column * strideX + topologyNodeWidth / 2,
      y: paddingY + row * strideY + topologyNodeHeight / 2,
    });
  });

  return { width, height, positions };
}
