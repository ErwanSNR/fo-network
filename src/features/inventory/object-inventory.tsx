"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { clientCoreConnections, clients, cables, closures, coreConnections, cores } from "@/mocks/network";
import type { ClientRecord, ClosureRecord } from "@/types/frontend";
import { DemoNotice, EmptyState, PageHeading, SearchBox, StatusPill } from "@/components/ui";

export function ClosureInventoryPage() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<ClosureRecord | null>(null);
  const visible = useMemo(() => closures.filter((item) =>
    [item.id, item.name, item.area, item.location].some((value) => value.toLowerCase().includes(query.trim().toLowerCase())),
  ), [query]);

  return (
    <div className="page-stack">
      <PageHeading eyebrow="NETWORK INFRASTRUCTURE" title="Closures" description="Inspect closure locations and separately documented cable and splice records." />
      <DemoNotice />
      <section className="panel inventory-panel">
        <div className="inventory-toolbar"><div><strong>{visible.length} closure records</strong><span> / demonstration data</span></div><SearchBox value={query} onChange={setQuery} placeholder="Search closure or location..." /></div>
        <div className="table-scroll"><table className="data-table">
          <thead><tr><th>Closure ID</th><th>Closure name</th><th>Location description</th><th>Associated cables</th><th>Connections</th><th>Status</th><th /></tr></thead>
          <tbody>{visible.map((closure) => {
            const splices = coreConnections.filter((connection) => connection.closureId === closure.id);
            return <tr key={closure.id} className="clickable-row" onClick={() => setSelected(closure)}>
              <td className="mono">{closure.id}</td>
              <td><strong className="table-primary">{closure.name}</strong><small className="table-secondary">{closure.type}</small></td>
              <td><span className="table-primary">{closure.location}</span><small className="table-secondary">{closure.area}</small></td>
              <td>{closure.cableIds.length} associated</td><td>{splices.length} documented splice{splices.length === 1 ? "" : "s"}</td>
              <td><StatusPill status={closure.status} /></td>
              <td><button className="table-action" type="button" onClick={(event) => { event.stopPropagation(); setSelected(closure); }}>Details <span aria-hidden="true">-&gt;</span></button></td>
            </tr>;
          })}</tbody>
        </table>{visible.length === 0 && <EmptyState title="No closures match this search" detail="Try searching by closure ID, name or location." />}</div>
        <div className="table-footnote">Associated cable presence is not evidence that cables are spliced together.</div>
      </section>
      {selected && <div className="drawer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
        <aside className="detail-drawer" role="dialog" aria-modal="true" aria-labelledby="closure-detail-title">
          <div className="drawer-header"><div><span className="eyebrow">CLOSURE RECORD</span><button className="icon-button drawer-close" type="button" aria-label="Close details" onClick={() => setSelected(null)}>×</button></div><h2 id="closure-detail-title">{selected.name}</h2><p className="mono">{selected.id} · {selected.type}</p></div>
          <div className="drawer-body">
            <div className="drawer-status"><span>Operational status</span><StatusPill status={selected.status} /></div>
            <div className="detail-grid"><div><span>Location</span><strong>{selected.location}</strong></div><div><span>Area</span><strong>{selected.area}</strong></div></div>
            <div className="drawer-section"><h3>Cables present</h3><p className="drawer-help">Presence records only; not a connection claim.</p>
              {selected.cableIds.map((id) => { const cable = cables.find((item) => item.id === id); return <div className="relationship-row" key={id}><span className="asset-icon cable-icon">C</span><div><strong>{cable?.name ?? id}</strong><small>{id} · {cable?.coreCount ?? "?"} core capacity</small></div><StatusPill status={cable?.status ?? "Unknown"} /></div>; })}
            </div>
            <div className="drawer-section"><h3>Explicit core connections</h3>
              {coreConnections.filter((item) => item.closureId === selected.id).length > 0
                ? coreConnections.filter((item) => item.closureId === selected.id).map((connection) => {
                  const from = cores.find((core) => core.id === connection.fromCoreId);
                  const to = cores.find((core) => core.id === connection.toCoreId);
                  return <div className="splice-record" key={connection.id}><div className="splice-heading"><span className="splice-mark">S</span><div><strong>{connection.id}</strong><small>Recorded core-to-core splice</small></div><StatusPill status={connection.verificationStatus} /></div><div className="splice-path"><span>{from?.cableId} / T{from?.tubeNumber} / C{from?.coreNumber}</span><b>↔</b><span>{to?.cableId} / T{to?.tubeNumber} / C{to?.coreNumber}</span></div></div>;
                })
                : <div className="unknown-inline">No core-to-core connection is recorded at this closure.</div>}
            </div>
            <Link href="/connections" className="button button-secondary full-button">Open connections inventory</Link>
          </div>
        </aside>
      </div>}
    </div>
  );
}

export function ClientInventoryPage() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<ClientRecord | null>(null);
  const visible = useMemo(() => clients.filter((item) =>
    [item.id, item.name, item.location, item.area].some((value) => value.toLowerCase().includes(query.trim().toLowerCase())),
  ), [query]);

  return (
    <div className="page-stack">
      <PageHeading eyebrow="NETWORK INFRASTRUCTURE" title="Clients" description="Review client sites and their explicitly recorded core associations." />
      <DemoNotice />
      <section className="panel inventory-panel">
        <div className="inventory-toolbar"><div><strong>{visible.length} client records</strong><span> / demonstration data</span></div><SearchBox value={query} onChange={setQuery} placeholder="Search client, ID or site..." /></div>
        <div className="table-scroll"><table className="data-table">
          <thead><tr><th>Client ID</th><th>Client name</th><th>Site / location</th><th>Connected cores</th><th>Connection status</th><th /></tr></thead>
          <tbody>{visible.map((client) => {
            const links = clientCoreConnections.filter((record) => record.clientId === client.id);
            return <tr key={client.id} className="clickable-row" onClick={() => setSelected(client)}>
              <td className="mono">{client.id}</td>
              <td><strong className="table-primary">{client.name}</strong><small className="table-secondary">{client.service}</small></td>
              <td><span className="table-primary">{client.location}</span><small className="table-secondary">{client.area}</small></td>
              <td>{links.length ? links.map((record) => record.coreId).join(", ") : "No recorded core"}</td>
              <td><StatusPill status={client.status} /></td>
              <td><button className="table-action" type="button" onClick={(event) => { event.stopPropagation(); setSelected(client); }}>Details <span aria-hidden="true">-&gt;</span></button></td>
            </tr>;
          })}</tbody>
        </table>{visible.length === 0 && <EmptyState title="No clients match this search" detail="Try searching by client name, ID or site location." />}</div>
        <div className="table-footnote">A client may have multiple core associations. Only listed associations are shown.</div>
      </section>
      {selected && <div className="drawer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
        <aside className="detail-drawer" role="dialog" aria-modal="true" aria-labelledby="client-detail-title">
          <div className="drawer-header"><div><span className="eyebrow">CLIENT RECORD</span><button className="icon-button drawer-close" type="button" aria-label="Close details" onClick={() => setSelected(null)}>×</button></div><h2 id="client-detail-title">{selected.name}</h2><p className="mono">{selected.id} · {selected.service}</p></div>
          <div className="drawer-body">
            <div className="drawer-status"><span>Connection status</span><StatusPill status={selected.status} /></div>
            <div className="detail-grid"><div><span>Site location</span><strong>{selected.location}</strong></div><div><span>Area</span><strong>{selected.area}</strong></div></div>
            <div className="drawer-section"><h3>Recorded core associations</h3>
              {clientCoreConnections.filter((item) => item.clientId === selected.id).length
                ? clientCoreConnections.filter((item) => item.clientId === selected.id).map((link) => {
                  const core = cores.find((item) => item.id === link.coreId);
                  const cable = cables.find((item) => item.id === core?.cableId);
                  return <div className="relationship-row" key={link.id}><span className="asset-icon core-icon">F</span><div><strong>{core ? `${core.cableId} · Tube ${core.tubeNumber} · Core ${core.coreNumber}` : link.coreId}</strong><small>{cable?.name ?? "Cable record unavailable"}</small></div><StatusPill status={link.verificationStatus} /></div>;
                })
                : <div className="unknown-inline">No core association is recorded for this client.</div>}
            </div>
            <div className="drawer-callout"><strong>Recorded path only</strong><p>Trace will show a complete path only where explicit core connection records support it. Unrecorded sections remain unknown.</p></div>
            <Link href="/trace" className="button button-primary full-button">Open network tracing</Link>
          </div>
        </aside>
      </div>}
    </div>
  );
}
