"use client";

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { cables, clientCoreConnections, clients, closures, coreConnections, cores } from "@/mocks/network";
import { DemoNotice, EmptyState, PageHeading, StatusPill } from "@/components/ui";
import { shouldStartTopologyPan } from "./topology-pan";

type NodeKind = "Cable" | "Closure" | "Client";
type TopologyNode = { id: string; label: string; sublabel: string; kind: NodeKind; x: number; y: number; status: "Normal" | "Disrupted" | "Unknown" };
type TopologyEdge = { from: string; to: string; label: string; kind: "presence" | "splice" | "client" };

const nodes: TopologyNode[] = [
  ...cables.map((item, index) => ({ id: item.id, label: item.name, sublabel: item.id, kind: "Cable" as const, x: 45, y: 58 + index * 116, status: item.status })),
  ...closures.map((item, index) => ({ id: item.id, label: item.name, sublabel: item.id, kind: "Closure" as const, x: 300, y: 58 + index * 116, status: item.status })),
  ...clients.map((item, index) => ({ id: item.id, label: item.name, sublabel: item.id, kind: "Client" as const, x: 565, y: 22 + index * 116, status: item.status })),
];

const edges: TopologyEdge[] = [
  ...closures.flatMap((closure) => closure.cableIds.map((cableId) => ({
    from: cableId, to: closure.id, label: "cable present", kind: "presence" as const,
  }))),
  ...coreConnections.map((connection) => {
    const from = cores.find((core) => core.id === connection.fromCoreId);
    const to = cores.find((core) => core.id === connection.toCoreId);
    return { from: from?.cableId ?? "", to: to?.cableId ?? "", label: `${connection.id} explicit core splice`, kind: "splice" as const };
  }),
  ...clientCoreConnections.map((connection) => {
    const core = cores.find((item) => item.id === connection.coreId);
    return { from: connection.clientId, to: core?.cableId ?? "", label: `${connection.coreId} client-core record`, kind: "client" as const };
  }),
];

export default function TopologyPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; offsetX: number; offsetY: number } | null>(null);
  const selected = nodes.find((node) => node.id === selectedId);
  const selectedEdges = useMemo(() => selectedId ? edges.filter((edge) => edge.from === selectedId || edge.to === selectedId) : [], [selectedId]);
  const connectionMarkup = edges.map((edge, index) => {
    const from = nodes.find((node) => node.id === edge.from);
    const to = nodes.find((node) => node.id === edge.to);
    if (!from || !to) return null;
    const sameColumn = from.kind === "Cable" && to.kind === "Cable";
    const left = from.x <= to.x ? from : to;
    const right = from.x <= to.x ? to : from;
    const x1 = sameColumn ? from.x + 168 : left.x + 168;
    const y1 = from.y + 32;
    const x2 = sameColumn ? to.x + 168 : right.x;
    const y2 = to.y + 32;
    const middle = sameColumn ? x1 + 76 : (x1 + x2) / 2;
    return <g key={`${edge.from}-${edge.to}-${edge.kind}-${index}`} className={`edge-group edge-${edge.kind}${selectedId && (edge.from === selectedId || edge.to === selectedId) ? " edge-highlight" : ""}`}>
      <path d={`M ${x1} ${y1} C ${middle} ${y1}, ${middle} ${y2}, ${x2} ${y2}`} />
      {edge.kind === "splice" && <text x={middle} y={(y1 + y2) / 2 - 7}>{edge.label}</text>}
    </g>;
  });

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!shouldStartTopologyPan(event.target)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, offsetX: offset.x, offsetY: offset.y };
  }
  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    setOffset({
      x: drag.current.offsetX + event.clientX - drag.current.x,
      y: drag.current.offsetY + event.clientY - drag.current.y,
    });
  }
  function endDrag() {
    drag.current = null;
  }

  return (
    <div className="page-stack">
      <PageHeading eyebrow="NETWORK TOOLS" title="Network topology" description="Explore a relationship view generated from explicit demonstration records." action={<span className="topology-count">{nodes.length} objects · {edges.length} relationships</span>} />
      <DemoNotice />
      <div className="topology-layout">
        <section className="panel topology-panel">
          <div className="topology-toolbar"><div className="topology-legend"><span><i className="legend-square cable" />Cable</span><span><i className="legend-square closure" />Closure</span><span><i className="legend-square client" />Client</span><span><i className="legend-line splice" />Core splice</span><span><i className="legend-line presence" />Presence only</span></div><div className="zoom-controls"><button type="button" aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(0.7, Number((value - 0.1).toFixed(1))))}>−</button><span>{Math.round(zoom * 100)}%</span><button type="button" aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(1.5, Number((value + 0.1).toFixed(1))))}>+</button><button type="button" className="fit-button" onClick={() => { setZoom(1); setOffset({ x: 0, y: 0 }); }}>Reset</button></div></div>
          <div className="topology-viewport" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} aria-label="Interactive network topology. Drag the background to pan.">
            <div className="topology-stage" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }}>
              <svg className="topology-edges" width="930" height="500" aria-hidden="true">{connectionMarkup}</svg>
              {nodes.map((node) => <button key={node.id} type="button" data-topology-node className={`topology-node node-${node.kind.toLowerCase()}${selectedId === node.id ? " node-selected" : ""}`} style={{ left: node.x, top: node.y }} onClick={() => setSelectedId(node.id)} aria-pressed={selectedId === node.id}>
                <span className="node-glyph">{node.kind === "Cable" ? "C" : node.kind === "Closure" ? "J" : "CL"}</span><span className="node-copy"><strong>{node.label}</strong><small>{node.sublabel}</small></span><i className={`node-status node-status-${node.status.toLowerCase()}`} />
              </button>)}
            </div>
            <div className="pan-hint">Drag the blank canvas to pan</div>
          </div>
          <div className="topology-footnote"><span className="legend-dot available" /> Dashed cable-presence lines do not imply that cables are connected. Solid splice links are shown only for recorded core-level relationships.</div>
        </section>
        <aside className="panel topology-details">
          {!selected ? <EmptyState title="Select a network object" detail="Choose a cable, closure or client node to inspect its recorded relationships." /> : <>
            <div className="section-heading"><div><span className="eyebrow">{selected.kind.toUpperCase()} RECORD</span><h2>{selected.label}</h2><p className="mono">{selected.id}</p></div><button className="icon-button" type="button" aria-label="Clear selected object" onClick={() => setSelectedId(null)}>×</button></div>
            <div className="drawer-status"><span>Operational status</span><StatusPill status={selected.status} /></div>
            <div className="drawer-section"><h3>Recorded topology relationships</h3>
              {selectedEdges.length ? selectedEdges.map((edge, index) => {
                const otherId = edge.from === selected.id ? edge.to : edge.from;
                const other = nodes.find((node) => node.id === otherId);
                return <div className="relationship-row" key={`${edge.kind}-${otherId}-${index}`}><span className={`asset-icon ${edge.kind === "splice" ? "splice-icon" : ` ${edge.kind}-icon`}`}>{edge.kind === "splice" ? "S" : other?.kind === "Client" ? "CL" : other?.kind === "Closure" ? "J" : "C"}</span><div><strong>{other?.label ?? otherId}</strong><small>{edge.label}</small></div><span className={`relationship-type ${edge.kind}`}>{edge.kind === "presence" ? "Presence" : edge.kind === "splice" ? "Splice" : "Client link"}</span></div>;
              }) : <div className="unknown-inline">No explicit topology relationship is recorded for this object.</div>}
            </div>
            <p className="detail-caption">Only recorded relationships appear here. No geographic positions or inferred connections are used.</p>
          </>}
        </aside>
      </div>
    </div>
  );
}
