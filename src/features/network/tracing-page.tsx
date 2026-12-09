"use client";

import { useMemo, useState } from "react";
import { cables, clientCoreConnections, clients, closures, coreConnections, cores } from "@/mocks/network";
import { DemoNotice, EmptyState, PageHeading, StatusPill } from "@/components/ui";
import {
  findRecordedTracePath,
  makeTraceStep,
  traceVerificationLabel,
} from "./trace-steps";

type StartOption = { id: string; kind: "Client" | "Cable" | "Closure"; label: string };

const startOptions: StartOption[] = [
  ...clients.map((item) => ({ id: item.id, kind: "Client" as const, label: `${item.id} · ${item.name}` })),
  ...cables.map((item) => ({ id: item.id, kind: "Cable" as const, label: `${item.id} · ${item.name}` })),
  ...closures.map((item) => ({ id: item.id, kind: "Closure" as const, label: `${item.id} · ${item.name}` })),
];

function getStartingCores(endpointId: string) {
  const endpoint = startOptions.find((item) => item.id === endpointId);
  if (endpoint?.kind === "Client") {
    return clientCoreConnections.filter((record) => record.clientId === endpointId).map((record) => ({
      coreId: record.coreId,
      label: `${record.coreId} · ${cores.find((item) => item.id === record.coreId)?.cableId ?? "Cable unknown"} / T${cores.find((item) => item.id === record.coreId)?.tubeNumber ?? "?"} / C${cores.find((item) => item.id === record.coreId)?.coreNumber ?? "?"}`,
    }));
  }
  if (endpoint?.kind === "Cable") {
    return cores.filter((core) => core.cableId === endpointId).map((core) => ({
      coreId: core.id,
      label: `${core.id} · Tube ${core.tubeNumber} / Core ${core.coreNumber}`,
    }));
  }
  const closureCoreIds = coreConnections.filter((connection) => connection.closureId === endpointId).flatMap((connection) => [connection.fromCoreId, connection.toCoreId]);
  return cores.filter((core) => closureCoreIds.includes(core.id)).map((core) => ({
    coreId: core.id,
    label: `${core.id} · ${core.cableId} / T${core.tubeNumber} / C${core.coreNumber}`,
  }));
}

export default function TracingPage() {
  const [endpointId, setEndpointId] = useState("CLT-001");
  const [coreId, setCoreId] = useState("CORE-001");
  const [reverse, setReverse] = useState<boolean | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const availableCores = useMemo(() => getStartingCores(endpointId), [endpointId]);
  const selectedCore = availableCores.find((item) => item.coreId === coreId) ?? availableCores[0];
  const selectedPath = selectedCore
    ? findRecordedTracePath(endpointId, selectedCore.coreId)
    : undefined;
  const endpointKind = startOptions.find((option) => option.id === endpointId)?.kind;
  const endpointIndex = selectedPath?.steps.indexOf(endpointId) ?? -1;
  const coreIndex = selectedPath?.steps.indexOf(selectedCore?.coreId ?? "") ?? -1;
  const automaticReverse = endpointKind === "Client"
    ? endpointIndex > (selectedPath?.steps.length ?? 0) / 2
    : coreIndex >= 0 && coreIndex < endpointIndex;
  const isReverse = reverse ?? automaticReverse;
  const directedIds = selectedPath
    ? isReverse ? [...selectedPath.steps].reverse() : selectedPath.steps
    : [];
  const anchorIndex = directedIds.indexOf(endpointId);
  const visibleStepIds = endpointKind === "Client" || anchorIndex < 0
    ? directedIds
    : directedIds.slice(anchorIndex);
  const pathSteps = visibleStepIds.map(makeTraceStep);
  const currentStep = pathSteps[selectedIndex];
  const relatedClients = selectedPath
    ? [...new Set(selectedPath.steps.flatMap((id) => {
      const link = clientCoreConnections.find((record) => record.id === id);
      return link ? [link.clientId] : [];
    }))].map((id) => clients.find((client) => client.id === id)).filter((client): client is NonNullable<typeof client> => Boolean(client))
    : [];
  const canNavigate = pathSteps.length > 0;

  function updateEndpoint(id: string) {
    setEndpointId(id);
    const firstCore = getStartingCores(id)[0];
    setCoreId(firstCore?.coreId ?? "");
    setReverse(null);
    setSelectedIndex(0);
  }

  function changeDirection() {
    setReverse(!isReverse);
    setSelectedIndex(0);
  }

  return (
    <div className="page-stack">
      <PageHeading eyebrow="NETWORK TOOLS" title="Network tracing" description="Follow documented connections one step at a time. Unknown sections are never inferred." action={<span className="demo-only-tag"><span /> DEMONSTRATION ONLY</span>} />
      <DemoNotice>Demonstration only. Trace paths are fictional, explicit mock records and are not operational network data.</DemoNotice>
      <section className="panel trace-selector">
        <div className="trace-selector-heading"><div><span className="eyebrow">TRACE CONFIGURATION</span><h2>Choose a starting point</h2><p>Select an object and a core when one is available.</p></div><div className="trace-step-count">{pathSteps.length ? `${pathSteps.length} documented steps` : "No documented path"}</div></div>
        <div className="trace-select-grid">
          <label className="form-field"><span>Starting client or network point</span><select value={endpointId} onChange={(event) => updateEndpoint(event.target.value)}>{(["Client", "Cable", "Closure"] as const).map((kind) => <optgroup key={kind} label={kind}>{startOptions.filter((option) => option.kind === kind).map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</optgroup>)}</select></label>
          <label className="form-field"><span>Starting core</span><select value={selectedCore?.coreId ?? ""} onChange={(event) => { setCoreId(event.target.value); setReverse(null); setSelectedIndex(0); }} disabled={!availableCores.length}>{availableCores.length ? availableCores.map((core) => <option key={core.coreId} value={core.coreId}>{core.label}</option>) : <option value="">No associated cores recorded</option>}</select></label>
          <button type="button" className="button button-primary trace-run-button" onClick={() => { setReverse(null); setSelectedIndex(0); }} disabled={!selectedPath}><span className="trace-button-icon">⌕</span> Build documented path</button>
        </div>
      </section>

      {!selectedPath ? <section className="panel trace-empty-panel">
        <EmptyState title={availableCores.length ? "No documented path for this core" : "No starting core is recorded"} detail={availableCores.length ? "The selected endpoint and core do not have a complete explicit path in the mock relationship data. No connection has been inferred." : "This network point has no explicit core relationship available for tracing."} />
        <div className="unknown-banner"><strong>Connection state: Unknown</strong><span>Try Meridian Logistics with CORE-001 to view the sample documented route.</span></div>
      </section> : <>
        <section className="panel trace-path-panel">
          <div className="section-heading"><div><h2>Documented network path</h2><p>{isReverse ? "Reverse direction" : "Forward direction"} · {selectedPath.reverseSupported ? "Reverse path supported by this mock record" : "Reverse path unavailable"}</p></div><button type="button" className="button button-secondary" disabled={!selectedPath.reverseSupported} onClick={changeDirection}><span className="reverse-icon">↔</span> {isReverse ? "Show forward path" : "Show reverse path"}</button></div>
          <div className="visual-trace" aria-label="Visual connection path">
            {pathSteps.map((step, index) => <div className={`visual-trace-step${selectedIndex === index ? " active" : ""}`} key={`${step.id}-${index}`}>
              <button type="button" className={`trace-node trace-node-${step.kind.toLowerCase().replace(/[^a-z]+/g, "-")}`} onClick={() => setSelectedIndex(index)} aria-pressed={selectedIndex === index}><span>{step.kind === "Client" ? "CL" : step.kind === "Cable" ? "C" : step.kind === "Closure" ? "J" : step.kind === "Core" ? "F" : step.kind === "Core splice" ? "S" : "↔"}</span><strong>{step.kind}</strong><small>{step.id}</small></button>{index < pathSteps.length - 1 && <span className="trace-connector"><i /></span>}
            </div>)}
          </div>
          <div className="trace-disclaimer"><span className="info-mark">i</span> Path steps follow the recorded association and splice SPL-001. Cable IDs and matching core numbers alone are not treated as proof of a connection.</div>
        </section>

        <div className="trace-detail-grid">
          <section className="panel trace-steps-panel">
            <div className="section-heading"><div><h2>Connection steps</h2><p>Choose a row to inspect the recorded object.</p></div><div className="step-pagination"><button type="button" className="icon-button" aria-label="Previous step" disabled={!canNavigate || selectedIndex === 0} onClick={() => setSelectedIndex((value) => Math.max(0, value - 1))}>←</button><span>{selectedIndex + 1} / {pathSteps.length}</span><button type="button" className="icon-button" aria-label="Next step" disabled={!canNavigate || selectedIndex >= pathSteps.length - 1} onClick={() => setSelectedIndex((value) => Math.min(pathSteps.length - 1, value + 1))}>→</button></div></div>
            <div className="trace-table-wrap"><table className="data-table trace-table"><thead><tr><th>#</th><th>Network object</th><th>Record detail</th><th>Verification</th></tr></thead><tbody>{pathSteps.map((step, index) => <tr key={`${step.id}-${index}`} className={`clickable-row${selectedIndex === index ? " selected-row" : ""}`} onClick={() => setSelectedIndex(index)}><td><span className="step-index">{String(index + 1).padStart(2, "0")}</span></td><td><strong className="table-primary">{step.kind}</strong><small className="table-secondary">{step.id}</small></td><td>{step.title}</td><td>{step.verification === null ? <span className="unknown-inline compact">{traceVerificationLabel(step.verification)}</span> : <StatusPill status={step.verification} />}</td></tr>)}</tbody></table></div>
          </section>
          <aside className="panel selected-step-panel">
            <div className="section-heading"><div><span className="eyebrow">SELECTED STEP {String(selectedIndex + 1).padStart(2, "0")}</span><h2>{currentStep?.kind ?? "Step detail"}</h2></div></div>
            {currentStep ? <><div className="selected-step-title"><strong>{currentStep.title}</strong><span className="mono">{currentStep.id}</span></div><p className="selected-step-description">{currentStep.subtitle}</p><div className="selected-core-details"><div><span>Step type</span><strong>{currentStep.kind}</strong></div><div><span>Verification status</span>{currentStep.verification === null ? <span className="unknown-inline compact">{traceVerificationLabel(currentStep.verification)}</span> : <StatusPill status={currentStep.verification} />}</div></div><div className="step-controls"><button type="button" className="button button-secondary" disabled={selectedIndex === 0} onClick={() => setSelectedIndex((value) => Math.max(0, value - 1))}>Previous step</button><button type="button" className="button button-primary" disabled={selectedIndex >= pathSteps.length - 1} onClick={() => setSelectedIndex((value) => Math.min(pathSteps.length - 1, value + 1))}>Next step</button></div></> : <EmptyState title="No step selected" detail="Choose a path step to inspect its details." />}
          </aside>
        </div>

        <section className="panel related-clients-panel">
          <div className="section-heading"><div><h2>Related clients</h2><p>Clients associated through the connected core records in this explicit mock path.</p></div><span className="record-count">{relatedClients.length} recorded</span></div>
          {relatedClients.length ? <div className="related-client-list">{relatedClients.map((client) => {
            const links = clientCoreConnections.filter((link) => link.clientId === client.id && selectedPath.steps.includes(link.id));
            return <div className="related-client-row" key={client.id}><span className="asset-icon client-icon">CL</span><div><strong>{client.name}</strong><small>{client.id} · {links.map((link) => link.coreId).join(", ")}</small></div><StatusPill status={client.status} /></div>;
          })}</div> : <EmptyState title="No related clients recorded" detail="No client-to-core records are part of this traced path." />}
        </section>
      </>}
    </div>
  );
}
