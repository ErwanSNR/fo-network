"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent,
} from "react";
import {
  ApiError,
  toApiError,
} from "@/lib/api/errors";
import {
  getCableDetail,
  getSplices,
  getTopology,
} from "@/lib/api/client";
import type {
  BackendSplice,
  BackendTopology,
} from "@/lib/api/backend-contract";
import { EmptyState, PageHeading } from "@/components/ui";
import {
  layoutTopologyGraph,
  topologyNodeHeight,
  topologyNodeWidth,
} from "@/features/network/topology-graph";
import { shouldStartTopologyPan } from "@/features/network/topology-pan";

type Selection =
  | { kind: "node"; id: string }
  | { kind: "edge"; id: string };

type GraphTransform = { x: number; y: number; scale: number };

function recordString(data: Record<string, unknown>, key: string): string | null {
  const value = data[key];
  return typeof value === "string" && value.length > 0 ? value : null;
}

function positiveId(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0
    ? value
    : null;
}

function nodeTypeLabel(node: BackendTopology["nodes"][number]): string {
  if (node.type === "SITE") {
    return recordString(node.data, "siteType") ?? "Site";
  }
  if (node.type === "CLOSURE") return "Closure";
  if (node.type === "CLIENT") return "Client";
  return "Fiber cable";
}

function nodeDetailFields(
  node: BackendTopology["nodes"][number],
): Array<{ label: string; value: string }> {
  const fields: Array<[string, unknown]> = [["Record ID", node.data.id]];
  if (node.type === "SITE") {
    fields.push(
      ["Site type", node.data.siteType],
      ["Address", node.data.address],
      ["Latitude", node.position?.lat],
      ["Longitude", node.position?.lng],
    );
  } else if (node.type === "CLOSURE") {
    fields.push(
      ["Code", node.data.code],
      ["Associated site ID", node.data.siteId],
      ["Recorded splice count", node.data.spliceCount],
    );
  } else if (node.type === "CLIENT") {
    fields.push(["Status", node.data.status], ["Site ID", node.data.siteId]);
  } else {
    fields.push(
      ["Code", node.data.code],
      ["Name", node.data.name],
      ["Cable type", node.data.cableType],
      ["Length (m)", node.data.lengthM],
      ["Core count", node.data.coreCount],
      ["Used cores", node.data.usedCores],
      ["Free cores", node.data.freeCores],
      ["Reserved cores", node.data.reservedCores],
      ["Damaged cores", node.data.damagedCores],
    );
  }

  return fields.flatMap(([label, value]) => {
    if (
      typeof value !== "string" &&
      typeof value !== "number"
    ) {
      return [];
    }
    return [{ label, value: String(value) }];
  });
}

function edgeClass(edge: BackendTopology["edges"][number]): string {
  if (edge.type === "CABLE") return "edge-cable";
  if (edge.type === "CABLE_END") return "edge-cable-end";
  if (edge.type === "CLIENT_LINK") return "edge-client";
  return "edge-location";
}

function edgeLabel(edge: BackendTopology["edges"][number]): string {
  if (edge.type === "CABLE") {
    const cableType = recordString(edge.data, "cableType");
    return [edge.label, cableType].filter(Boolean).join(" · ") || "Cable";
  }
  if (edge.type === "CABLE_END") {
    return `Cable end ${edge.label ?? recordString(edge.data, "endLabel") ?? ""}`.trim();
  }
  return edge.type === "CLIENT_LINK" ? "Client link" : "Located in";
}

function edgeCableId(edge: BackendTopology["edges"][number]): number | null {
  return positiveId(
    edge.type === "CABLE" ? edge.data.id : edge.data.cableId,
  );
}

function relationshipLabel(edge: BackendTopology["edges"][number]): string {
  if (edge.type === "CABLE") {
    return `Cable ${edge.label ?? recordString(edge.data, "code") ?? "recorded"}`;
  }
  return edgeLabel(edge);
}

export default function TopologyPage() {
  const [mode, setMode] = useState<"NETWORK" | "OBJECT">("NETWORK");
  const [includeClients, setIncludeClients] = useState(true);
  const [result, setResult] = useState<BackendTopology | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [transform, setTransform] = useState<GraphTransform>({
    x: 0,
    y: 0,
    scale: 1,
  });
  const [cableDetailState, setCableDetailState] = useState<{
    id: number;
    data: Awaited<ReturnType<typeof getCableDetail>>;
  } | null>(null);
  const [cableDetailErrorState, setCableDetailErrorState] = useState<{
    id: number;
    error: ApiError;
  } | null>(null);
  const [spliceState, setSpliceState] = useState<{
    closureId: number;
    records: BackendSplice[];
  } | null>(null);
  const [spliceErrorState, setSpliceErrorState] = useState<{
    closureId: number;
    error: ApiError;
  } | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerX: number;
    pointerY: number;
    transformX: number;
    transformY: number;
  } | null>(null);
  const loadSequence = useRef(0);

  const loadTopology = useCallback(async (
    nextMode: "NETWORK" | "OBJECT",
    nextIncludeClients: boolean,
  ) => {
    const sequence = ++loadSequence.current;
    setLoading(true);
    setError(null);
    try {
      const topology = await getTopology(nextMode, nextIncludeClients);
      if (sequence === loadSequence.current) {
        setResult(topology);
      }
    } catch (caught) {
      if (sequence === loadSequence.current) {
        setError(toApiError(caught));
      }
    } finally {
      if (sequence === loadSequence.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    const sequence = ++loadSequence.current;
    void getTopology("NETWORK", true)
      .then((topology) => {
        if (active && sequence === loadSequence.current) {
          setResult(topology);
        }
      })
      .catch((caught) => {
        if (active && sequence === loadSequence.current) {
          setError(toApiError(caught));
        }
      })
      .finally(() => {
        if (active && sequence === loadSequence.current) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const layout = useMemo(
    () => (result ? layoutTopologyGraph(result.nodes) : null),
    [result],
  );
  const selectedNode =
    selection?.kind === "node"
      ? result?.nodes.find((node) => node.id === selection.id) ?? null
      : null;
  const selectedEdge =
    selection?.kind === "edge"
      ? result?.edges.find((edge) => edge.id === selection.id) ?? null
      : null;

  const selectedCableId = selectedNode
    ? selectedNode.type === "CABLE"
      ? positiveId(selectedNode.data.id)
      : null
    : selectedEdge
      ? edgeCableId(selectedEdge)
      : null;
  const selectedClosureId =
    selectedNode?.type === "CLOSURE"
      ? positiveId(selectedNode.data.id)
      : null;

  useEffect(() => {
    if (selectedCableId === null) return;
    let active = true;
    void getCableDetail(selectedCableId)
      .then((detail) => {
        if (active) {
          setCableDetailState({ id: selectedCableId, data: detail });
          setCableDetailErrorState((current) =>
            current?.id === selectedCableId ? null : current,
          );
        }
      })
      .catch((caught) => {
        if (active) {
          setCableDetailErrorState({
            id: selectedCableId,
            error: toApiError(caught),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [selectedCableId]);

  useEffect(() => {
    if (selectedClosureId === null) return;
    let active = true;
    void getSplices(selectedClosureId)
      .then((records) => {
        if (active) {
          setSpliceState({ closureId: selectedClosureId, records });
          setSpliceErrorState((current) =>
            current?.closureId === selectedClosureId ? null : current,
          );
        }
      })
      .catch((caught) => {
        if (active) {
          setSpliceErrorState({
            closureId: selectedClosureId,
            error: toApiError(caught),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [selectedClosureId]);

  const fitToScreen = useCallback(() => {
    if (!layout || !viewportRef.current) return;
    const viewport = viewportRef.current;
    const scale = Math.min(
      (viewport.clientWidth - 36) / layout.width,
      (viewport.clientHeight - 36) / layout.height,
      1.5,
    );
    const fittedScale = Math.max(0.35, scale);
    setTransform({
      scale: fittedScale,
      x: (viewport.clientWidth - layout.width * fittedScale) / 2,
      y: (viewport.clientHeight - layout.height * fittedScale) / 2,
    });
  }, [layout]);

  useEffect(() => {
    fitToScreen();
  }, [fitToScreen]);

  const visibleEdges = useMemo(() => {
    if (!result || !layout) return [];
    return result.edges.flatMap((edge) => {
      const source = layout.positions.get(edge.source);
      const target = layout.positions.get(edge.target);
      return source && target ? [{ edge, source, target }] : [];
    });
  }, [layout, result]);

  function zoomBy(factor: number) {
    setTransform((current) => ({
      ...current,
      scale: Math.min(2.5, Math.max(0.35, current.scale * factor)),
    }));
  }

  function handleWheel(event: WheelEvent<HTMLDivElement>) {
    event.preventDefault();
    const viewport = viewportRef.current;
    if (!viewport) return;
    const bounds = viewport.getBoundingClientRect();
    const pointerX = event.clientX - bounds.left;
    const pointerY = event.clientY - bounds.top;
    setTransform((current) => {
      const scale = Math.min(
        2.5,
        Math.max(0.35, current.scale * (event.deltaY < 0 ? 1.1 : 0.9)),
      );
      const worldX = (pointerX - current.x) / current.scale;
      const worldY = (pointerY - current.y) / current.scale;
      return {
        scale,
        x: pointerX - worldX * scale,
        y: pointerY - worldY * scale,
      };
    });
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!shouldStartTopologyPan(event.target)) return;
    dragRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      transformX: transform.x,
      transformY: transform.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    setTransform((current) => ({
      ...current,
      x: drag.transformX + event.clientX - drag.pointerX,
      y: drag.transformY + event.clientY - drag.pointerY,
    }));
  }

  function stopPointerDrag(event: ReactPointerEvent<HTMLDivElement>) {
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function selectNode(id: string) {
    setSelection({ kind: "node", id });
  }

  function selectEdge(id: string) {
    setSelection({ kind: "edge", id });
  }

  const adjacentEdges = selectedNode && result
    ? result.edges.filter(
        (edge) =>
          edge.source === selectedNode.id || edge.target === selectedNode.id,
      )
    : [];
  const sourceNode = selectedEdge
    ? result?.nodes.find((node) => node.id === selectedEdge.source)
    : null;
  const targetNode = selectedEdge
    ? result?.nodes.find((node) => node.id === selectedEdge.target)
    : null;
  const cableDetails =
    selectedCableId !== null && cableDetailState?.id === selectedCableId
      ? cableDetailState.data
      : null;
  const cableDetailsError =
    selectedCableId !== null &&
    cableDetailErrorState?.id === selectedCableId
      ? cableDetailErrorState.error
      : null;
  const cableDetailsLoading =
    selectedCableId !== null && cableDetails === null && cableDetailsError === null;
  const splices =
    selectedClosureId !== null &&
    spliceState?.closureId === selectedClosureId
      ? spliceState.records
      : [];
  const splicesError =
    selectedClosureId !== null &&
    spliceErrorState?.closureId === selectedClosureId
      ? spliceErrorState.error
      : null;
  const splicesLoading =
    selectedClosureId !== null && spliceState?.closureId !== selectedClosureId &&
    spliceErrorState?.closureId !== selectedClosureId;

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="NETWORK TOOLS"
        title="Network topology"
        description="Interactive diagram of backend-recorded network nodes and relationships."
      />

      {error && (
        <div className="inline-error" role="alert">
          <div>
            <strong>Live API error</strong>
            <p>{error.message}</p>
          </div>
          <button
            type="button"
            onClick={() => void loadTopology(mode, includeClients)}
          >
            Retry
          </button>
        </div>
      )}

      <section className="panel topology-controls">
        <label className="form-field">
          <span>Topology mode</span>
          <select
            value={mode}
            onChange={(event) => {
              const nextMode = event.target.value as "NETWORK" | "OBJECT";
              setSelection(null);
              setMode(nextMode);
              void loadTopology(nextMode, includeClients);
            }}
          >
            <option value="NETWORK">NETWORK</option>
            <option value="OBJECT">OBJECT</option>
          </select>
        </label>
        <label className="form-field">
          <span>Include clients</span>
          <select
            value={includeClients ? "yes" : "no"}
            onChange={(event) => {
              const nextIncludeClients = event.target.value === "yes";
              setSelection(null);
              setIncludeClients(nextIncludeClients);
              void loadTopology(mode, nextIncludeClients);
            }}
          >
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </label>
        <button
          className="button button-secondary topology-refresh"
          type="button"
          disabled={loading}
          onClick={() => {
            setSelection(null);
            void loadTopology(mode, includeClients);
          }}
        >
          {loading ? "Refreshing…" : "Refresh"}
        </button>
        {result && (
          <span className="topology-count" aria-live="polite">
            {result.stats.nodes} nodes · {result.stats.edges} relationships
          </span>
        )}
      </section>

      {loading && !result ? (
        <section className="panel">
          <div className="empty-state" role="status">
            Loading topology…
          </div>
        </section>
      ) : result ? (
        <>
          {result.nodes.length === 0 ? (
            <section className="panel">
              <EmptyState
                title="No topology nodes"
                detail="The backend returned no sites, closures, clients, or cables for this view."
              />
            </section>
          ) : (
            <div className="topology-layout">
              <section className="panel topology-panel">
                <div className="topology-toolbar">
                  <div className="topology-legend" aria-label="Node legend">
                    <span><i className="legend-square site" />Site / POP / ODC / ODP</span>
                    <span><i className="legend-square closure" />Closure</span>
                    <span><i className="legend-square client" />Client</span>
                    <span><i className="legend-square cable" />Cable</span>
                  </div>
                  <div className="zoom-controls" aria-label="Graph controls">
                    <button
                      type="button"
                      aria-label="Zoom out"
                      onClick={() => zoomBy(0.85)}
                    >
                      −
                    </button>
                    <span>{Math.round(transform.scale * 100)}%</span>
                    <button
                      type="button"
                      aria-label="Zoom in"
                      onClick={() => zoomBy(1.18)}
                    >
                      +
                    </button>
                    <button
                      className="fit-button"
                      type="button"
                      onClick={fitToScreen}
                    >
                      Fit
                    </button>
                  </div>
                </div>
                <div
                  className="topology-viewport"
                  ref={viewportRef}
                  onWheel={handleWheel}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={stopPointerDrag}
                  onPointerCancel={stopPointerDrag}
                  aria-label="Interactive network topology diagram"
                >
                  {layout && (
                    <div
                      className="topology-stage"
                      style={{
                        width: layout.width,
                        height: layout.height,
                        transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
                      }}
                    >
                      <svg
                        className="topology-edges"
                        width={layout.width}
                        height={layout.height}
                        aria-label="Backend-recorded relationships"
                      >
                        {visibleEdges.map(({ edge, source, target }) => {
                          const controlX = (source.x + target.x) / 2;
                          const controlY = (source.y + target.y) / 2;
                          const path = `M ${source.x} ${source.y} Q ${controlX} ${controlY} ${target.x} ${target.y}`;
                          const labelX = (source.x + target.x) / 2;
                          const labelY = (source.y + target.y) / 2 - 7;
                          const selected =
                            selection?.kind === "edge" &&
                            selection.id === edge.id;
                          const edgeSource = result.nodes.find(
                            (node) => node.id === edge.source,
                          );
                          const edgeTarget = result.nodes.find(
                            (node) => node.id === edge.target,
                          );
                          return (
                            <g
                              className={`edge-group ${edgeClass(edge)}${selected ? " edge-highlight" : ""}`}
                              data-topology-edge
                              key={edge.id}
                              role="button"
                              tabIndex={0}
                              aria-label={`${edgeLabel(edge)} between ${edgeSource?.label ?? edge.source} and ${edgeTarget?.label ?? edge.target}`}
                              onClick={() => selectEdge(edge.id)}
                              onKeyDown={(event) => {
                                if (event.key === "Enter" || event.key === " ") {
                                  event.preventDefault();
                                  selectEdge(edge.id);
                                }
                              }}
                            >
                              <title>{edgeLabel(edge)}</title>
                              <path d={path} />
                              <path className="edge-hit" d={path} />
                              <text x={labelX} y={labelY}>
                                {edgeLabel(edge)}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                      {result.nodes.map((node) => {
                        const position = layout.positions.get(node.id);
                        if (!position) return null;
                        const selected =
                          selection?.kind === "node" &&
                          selection.id === node.id;
                        const kind = node.type.toLowerCase();
                        const subtype = nodeTypeLabel(node);
                        return (
                          <button
                            className={`topology-node node-${kind}${selected ? " node-selected" : ""}`}
                            data-topology-node
                            key={node.id}
                            type="button"
                            aria-pressed={selected}
                            aria-label={`${subtype}: ${node.label}`}
                            style={{
                              left: position.x - topologyNodeWidth / 2,
                              top: position.y - topologyNodeHeight / 2,
                            }}
                            onClick={() => selectNode(node.id)}
                          >
                            <span className="node-glyph">
                              {node.type === "CABLE"
                                ? "FO"
                                : subtype.slice(0, 3).toUpperCase()}
                            </span>
                            <span className="node-copy">
                              <strong title={node.label}>{node.label}</strong>
                              <small>{subtype}</small>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <span className="pan-hint">
                    Drag background to pan · scroll to zoom
                  </span>
                </div>
                <div className="topology-footnote">
                  <i className="legend-dot" />
                  Diagram positions are for layout, not geographic coordinates.
                  Lines represent only relationships returned by the backend;
                  core-number matches are not treated as connections.
                </div>
              </section>

              <aside className="panel topology-details" aria-live="polite">
                {!selection ? (
                  <EmptyState
                    title="Select a node or relationship"
                    detail="Choose a graph item to inspect its backend data and recorded connections."
                  />
                ) : selectedNode ? (
                  <>
                    <div className="section-heading">
                      <div>
                        <span className="eyebrow">{nodeTypeLabel(selectedNode)}</span>
                        <h2>{selectedNode.label}</h2>
                      </div>
                    </div>
                    <dl className="topology-detail-list">
                      {nodeDetailFields(selectedNode).map((field) => (
                        <div key={field.label}>
                          <dt>{field.label}</dt>
                          <dd>{field.value}</dd>
                        </div>
                      ))}
                    </dl>
                    <section className="topology-detail-section">
                      <h3>Recorded relationships</h3>
                      {adjacentEdges.length === 0 ? (
                        <p className="topology-detail-note">
                          No related edges were returned for this object in
                          the current topology response.
                        </p>
                      ) : (
                        <ul className="topology-relation-list">
                          {adjacentEdges.map((edge) => {
                            const otherId =
                              edge.source === selectedNode.id
                                ? edge.target
                                : edge.source;
                            const otherNode = result.nodes.find(
                              (node) => node.id === otherId,
                            );
                            return (
                              <li key={edge.id}>
                                <span>{relationshipLabel(edge)}</span>
                                <strong>
                                  {otherNode?.label ?? "Unresolved backend node"}
                                </strong>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </section>
                  </>
                ) : selectedEdge ? (
                  <>
                    <div className="section-heading">
                      <div>
                        <span className="eyebrow">Recorded relationship</span>
                        <h2>{edgeLabel(selectedEdge)}</h2>
                      </div>
                    </div>
                    <dl className="topology-detail-list">
                      <div><dt>Relationship type</dt><dd>{selectedEdge.type}</dd></div>
                      <div><dt>From</dt><dd>{sourceNode?.label ?? "Unresolved backend node"}</dd></div>
                      <div><dt>To</dt><dd>{targetNode?.label ?? "Unresolved backend node"}</dd></div>
                    </dl>
                  </>
                ) : (
                  <EmptyState
                    title="Selection unavailable"
                    detail="Refresh the graph to load the latest backend records."
                  />
                )}

                {selectedCableId !== null && (
                  <section className="topology-detail-section">
                    <h3>Cable tubes and cores</h3>
                    {cableDetailsLoading ? (
                      <p className="topology-detail-note" role="status">
                        Loading cable detail…
                      </p>
                    ) : cableDetailsError ? (
                      <p className="topology-detail-error" role="alert">
                        {cableDetailsError.message}
                      </p>
                    ) : cableDetails ? (
                      <>
                        <p className="topology-detail-note">
                          {cableDetails.tubeCount} tubes · {cableDetails.coreCount} cores
                        </p>
                        <ul className="topology-relation-list">
                          {cableDetails.tubes.map((tube) => (
                            <li key={tube.id}>
                              <span>
                                Tube {tube.tubeNumber} · {tube.color}
                              </span>
                              <strong>
                                {tube.cores.length} cores ·{" "}
                                {tube.cores
                                  .map((core) => `${core.coreNumber} ${core.status}`)
                                  .join(", ") || "No core records"}
                              </strong>
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <p className="topology-detail-note">
                        Tube and core details are not available.
                      </p>
                    )}
                  </section>
                )}

                {selectedClosureId !== null && (
                  <section className="topology-detail-section">
                    <h3>Recorded splices</h3>
                    {splicesLoading ? (
                      <p className="topology-detail-note" role="status">
                        Loading splice records…
                      </p>
                    ) : splicesError ? (
                      <p className="topology-detail-error" role="alert">
                        {splicesError.message}
                      </p>
                    ) : splices.length === 0 ? (
                      <p className="topology-detail-note">
                        No splice records were returned for this closure.
                      </p>
                    ) : (
                      <ul className="topology-relation-list">
                        {splices.map((splice) => (
                          <li key={splice.id}>
                            <span>
                              {splice.coreA.cable.code} T{splice.coreA.tubeNumber}
                              /C{splice.coreA.coreNumber}
                              {" ↔ "}
                              {splice.coreB.cable.code} T{splice.coreB.tubeNumber}
                              /C{splice.coreB.coreNumber}
                            </span>
                            <strong>
                              {splice.spliceType}
                              {splice.lossDb === null
                                ? ""
                                : ` · ${splice.lossDb} dB`}
                            </strong>
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="topology-detail-note">
                      Only explicit splice records are shown; no connection is
                      inferred from matching core numbers.
                    </p>
                  </section>
                )}
              </aside>
            </div>
          )}

          {result.warnings.length > 0 && (
            <div className="inline-error topology-warnings" role="status">
              <div>
                <strong>Some backend relationships could not be displayed</strong>
                {result.warnings.map((warning, index) => (
                  <p key={`${index}-${warning}`}>{warning}</p>
                ))}
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
