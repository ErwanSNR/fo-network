"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { cables, clientCoreConnections, clients, coreConnections, cores } from "@/mocks/network";
import type { AllocationStatus } from "@/types/frontend";
import { DemoNotice, EmptyState, PageHeading, SearchBox, StatusPill } from "@/components/ui";

export default function ConnectionsPage() {
  const [cableFilter, setCableFilter] = useState("All cables");
  const [allocationFilter, setAllocationFilter] = useState("All allocations");
  const [query, setQuery] = useState("");
  const [selectedCore, setSelectedCore] = useState<string | null>(null);
  const selectedCorePanelRef = useRef<HTMLElement | null>(null);
  const visibleCores = useMemo(() => cores.filter((core) => {
    const cable = cables.find((item) => item.id === core.cableId);
    const matchesText = !query.trim() || [core.id, core.cableId, cable?.name ?? "", String(core.tubeNumber), String(core.coreNumber)].some((value) => value.toLowerCase().includes(query.trim().toLowerCase()));
    return matchesText && (cableFilter === "All cables" || core.cableId === cableFilter) && (allocationFilter === "All allocations" || core.allocationStatus === allocationFilter);
  }), [allocationFilter, cableFilter, query]);
  const selected = cores.find((core) => core.id === selectedCore);
  useEffect(() => {
    if (selected) {
      selectedCorePanelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [selected, selectedCore]);
  const relatedSplices = selected ? coreConnections.filter((item) => item.fromCoreId === selected.id || item.toCoreId === selected.id) : [];
  const relatedClients = selected ? clientCoreConnections.filter((item) => item.coreId === selected.id) : [];
  const allocations: AllocationStatus[] = ["Available", "Used", "Reserved"];

  return (
    <div className="page-stack">
      <PageHeading eyebrow="NETWORK INFRASTRUCTURE" title="Core connections" description="Explore cable, tube and core records alongside explicitly documented relationships." action={<Link className="button button-secondary" href="/trace">Open tracing</Link>} />
      <DemoNotice />
      <div className="connection-summary"><div><span>Allocation status</span><div>{allocations.map((status) => <StatusPill key={status} status={status} />)}</div></div><div><span>Operational status</span><div><StatusPill status="Normal" /><StatusPill status="Disrupted" /><StatusPill status="Unknown" /></div></div><div><span>Verification status</span><div><StatusPill status="Verified" /><StatusPill status="Unverified" /></div></div></div>
      <section className="panel inventory-panel">
        <div className="inventory-toolbar">
          <div><strong>Core inventory</strong><span> / {visibleCores.length} shown · selected mock records</span></div>
          <div className="toolbar-controls">
            <SearchBox value={query} onChange={setQuery} placeholder="Search core or cable..." />
            <label className="filter-select"><span className="sr-only">Filter by cable</span><select value={cableFilter} onChange={(event) => setCableFilter(event.target.value)}><option>All cables</option>{cables.map((cable) => <option key={cable.id} value={cable.id}>{cable.id}</option>)}</select></label>
            <label className="filter-select"><span className="sr-only">Filter by allocation</span><select value={allocationFilter} onChange={(event) => setAllocationFilter(event.target.value)}><option>All allocations</option>{allocations.map((status) => <option key={status}>{status}</option>)}</select></label>
          </div>
        </div>
        <div className="table-scroll"><table className="data-table">
          <thead><tr><th>Cable</th><th>Tube</th><th>Core</th><th>Allocation</th><th>Operational</th><th>Verification</th><th>Recorded links</th><th /></tr></thead>
          <tbody>{visibleCores.map((core) => {
            const cable = cables.find((item) => item.id === core.cableId);
            const spliceCount = coreConnections.filter((item) => item.fromCoreId === core.id || item.toCoreId === core.id).length;
            const clientCount = clientCoreConnections.filter((item) => item.coreId === core.id).length;
            return <tr key={core.id} className={`clickable-row${selectedCore === core.id ? " selected-row" : ""}`} onClick={() => setSelectedCore(core.id)}>
              <td><strong className="table-primary">{core.cableId}</strong><small className="table-secondary">{cable?.name}</small></td><td>Tube {core.tubeNumber}</td><td><span className="core-number">Core {core.coreNumber}</span><small className="table-secondary">{core.id}</small></td>
              <td><StatusPill status={core.allocationStatus} /></td><td><StatusPill status={core.operationalStatus} /></td><td><StatusPill status={core.verificationStatus} /></td><td>{spliceCount} splice · {clientCount} client</td>
              <td><button className="table-action" type="button" onClick={(event) => { event.stopPropagation(); setSelectedCore(core.id); }}>Inspect</button></td>
            </tr>;
          })}</tbody>
        </table>{visibleCores.length === 0 && <EmptyState title="No core records found" detail="Change the selected cable, allocation or search term." />}</div>
        <div className="table-footnote">The core list contains selected demonstration records; summary capacity is illustrative. Matching core numbers do not establish a connection.</div>
      </section>

      <section className="panel relationship-panel">
        <div className="section-heading"><div><h2>Explicit relationship records</h2><p>Core-to-core connections are represented independently from cable and closure presence.</p></div><span className="record-count">{coreConnections.length} recorded splice</span></div>
        {coreConnections.map((connection) => {
          const from = cores.find((core) => core.id === connection.fromCoreId);
          const to = cores.find((core) => core.id === connection.toCoreId);
          const closure = connection.closureId;
          return <div className="explicit-connection" key={connection.id}>
            <span className="splice-mark">S</span>
            <div className="explicit-endpoint"><strong>{from?.cableId} · T{from?.tubeNumber} · C{from?.coreNumber}</strong><small>{from?.id}</small></div>
            <div className="connection-link-line"><span>{connection.id}</span><i /></div>
            <div className="explicit-endpoint"><strong>{to?.cableId} · T{to?.tubeNumber} · C{to?.coreNumber}</strong><small>{to?.id}</small></div>
            <div className="explicit-meta"><span>{closure}</span><StatusPill status={connection.verificationStatus} /></div>
          </div>;
        })}
        <div className="client-links-heading"><strong>Client-to-core associations</strong><span>Recorded separately from core splices</span></div>
        <div className="association-tags">{clientCoreConnections.map((record) => {
          const client = clients.find((item) => item.id === record.clientId);
          return <span className="association-tag" key={record.id}>{client?.name ?? record.clientId}<b>↔</b>{record.coreId}<StatusPill status={record.verificationStatus} /></span>;
        })}</div>
      </section>
      {selected && <section ref={selectedCorePanelRef} className="panel selected-core-panel">
        <div className="section-heading"><div><h2>Selected core detail</h2><p>{selected.cableId} / Tube {selected.tubeNumber} / Core {selected.coreNumber}</p></div><button className="icon-button" type="button" onClick={() => setSelectedCore(null)} aria-label="Close core detail">×</button></div>
        <div className="selected-core-details"><div><span>Allocation</span><StatusPill status={selected.allocationStatus} /></div><div><span>Operational</span><StatusPill status={selected.operationalStatus} /></div><div><span>Verification</span><StatusPill status={selected.verificationStatus} /></div><div><span>Assignment note</span><strong>{selected.assignment}</strong></div></div>
        <div className="drawer-section"><h3>Recorded relationships</h3>
          {relatedSplices.length === 0 && relatedClients.length === 0 && <div className="unknown-inline">No explicit core or client relationship is recorded for this core.</div>}
          {relatedSplices.map((record) => <div className="relationship-row" key={record.id}><span className="splice-mark">S</span><div><strong>{record.fromCoreId} ↔ {record.toCoreId}</strong><small>At {record.closureId} · {record.id}</small></div><StatusPill status={record.verificationStatus} /></div>)}
          {relatedClients.map((record) => <div className="relationship-row" key={record.id}><span className="asset-icon client-icon">CL</span><div><strong>{clients.find((client) => client.id === record.clientId)?.name ?? record.clientId}</strong><small>Explicit client-core association {record.id}</small></div><StatusPill status={record.verificationStatus} /></div>)}
        </div>
      </section>}
    </div>
  );
}
