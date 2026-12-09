"use client";

import { FormEvent, useEffect, useState } from "react";
import { ApiError, toApiError } from "@/lib/api/errors";
import { createCircuit, getCircuits, getClients, getSites } from "@/lib/api/client";
import type { BackendCircuit, BackendClient, BackendSite } from "@/lib/api/backend-contract";
import { EmptyState, PageHeading } from "@/components/ui";

export default function LiveCircuitsPage() {
  const [items, setItems] = useState<BackendCircuit[]>([]);
  const [sites, setSites] = useState<BackendSite[]>([]);
  const [clients, setClients] = useState<BackendClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [success, setSuccess] = useState("");
  const [name, setName] = useState("");
  const [siteAId, setSiteAId] = useState("");
  const [siteBId, setSiteBId] = useState("");
  const [clientId, setClientId] = useState("");
  const [status, setStatus] = useState("ACTIVE");
  const [note, setNote] = useState("");

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const [circuits, liveSites, liveClients] = await Promise.all([getCircuits(), getSites(), getClients()]);
      setItems(circuits); setSites(liveSites); setClients(liveClients);
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    Promise.all([getCircuits(), getSites(), getClients()])
      .then(([liveCircuits, liveSites, liveClients]) => {
        setItems(liveCircuits);
        setSites(liveSites);
        setClients(liveClients);
      })
      .catch((caught) => setError(toApiError(caught)))
      .finally(() => setLoading(false));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!siteAId || !siteBId) {
      setError(new ApiError(400, "VALIDATION_ERROR", "Select both circuit endpoint sites."));
      return;
    }
    if (siteAId === siteBId) {
      setError(new ApiError(400, "VALIDATION_ERROR", "The two circuit endpoints must be different sites."));
      return;
    }
    setSubmitting(true); setError(null); setSuccess("");
    try {
      await createCircuit({
        name: name.trim(),
        siteAId: Number(siteAId),
        siteBId: Number(siteBId),
        ...(clientId ? { clientId: Number(clientId) } : {}),
        status,
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      setName(""); setSiteAId(""); setSiteBId(""); setClientId(""); setNote("");
      setSuccess("Circuit created and saved by the backend.");
      await refresh();
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-stack">
      <PageHeading eyebrow="NETWORK INFRASTRUCTURE" title="Circuits" description="Create and review live circuits between two sites." />
      {error && <div className="inline-error" role="alert"><div><strong>Live API error</strong><p>{error.message}</p></div><button type="button" onClick={() => void refresh()}>Retry</button></div>}
      {success && <div className="inline-success" role="status"><span>{success}</span><button type="button" aria-label="Dismiss" onClick={() => setSuccess("")}>×</button></div>}
      <section className="panel" style={{ padding: 16 }}>
        <form className="form-grid" onSubmit={submit}>
          <label className="form-field form-span"><span>Circuit name *</span><input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Circuit name" /></label>
          <label className="form-field"><span>Site A *</span><select required value={siteAId} onChange={(event) => setSiteAId(event.target.value)}><option value="">Select site A</option>{sites.map((site) => <option key={site.id} value={site.id}>{site.name} (ID {site.id})</option>)}</select></label>
          <label className="form-field"><span>Site B *</span><select required value={siteBId} onChange={(event) => setSiteBId(event.target.value)}><option value="">Select site B</option>{sites.map((site) => <option key={site.id} value={site.id}>{site.name} (ID {site.id})</option>)}</select></label>
          <label className="form-field"><span>Client</span><select value={clientId} onChange={(event) => setClientId(event.target.value)}><option value="">No client</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.name} (ID {client.id})</option>)}</select></label>
          <label className="form-field"><span>Status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="ACTIVE">ACTIVE</option><option value="INACTIVE">INACTIVE</option></select></label>
          <label className="form-field form-span"><span>Note</span><input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Optional circuit note" /></label>
          <div className="form-actions form-span"><button className="button button-primary" type="submit" disabled={submitting}>{submitting ? "Saving…" : "Create circuit"}</button></div>
        </form>
      </section>
      <section className="panel inventory-panel">
        <div className="inventory-toolbar"><div><strong>{loading ? "Loading circuits…" : `${items.length} circuit records`}</strong><span> / returned by the backend</span></div></div>
        {loading ? <div className="empty-state" role="status">Loading circuits…</div> : items.length === 0 ? <EmptyState title="No circuit records" detail="Create the first circuit above." /> : (
          <div className="table-scroll"><table className="data-table"><thead><tr><th>ID</th><th>Name</th><th>Site A</th><th>Site B</th><th>Client</th><th>Status</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td className="mono">{item.id}</td><td><strong className="table-primary">{item.name}</strong></td><td>{item.siteAId}</td><td>{item.siteBId}</td><td>{item.clientId ?? "None"}</td><td>{item.status}</td></tr>)}</tbody></table></div>
        )}
      </section>
    </div>
  );
}
