"use client";

import { FormEvent, useEffect, useState } from "react";
import { ApiError, toApiError } from "@/lib/api/errors";
import { createClient, getClients, getSites } from "@/lib/api/client";
import type { BackendClient, BackendSite } from "@/lib/api/backend-contract";
import { EmptyState, PageHeading } from "@/components/ui";

export default function LiveClientsPage() {
  const [items, setItems] = useState<BackendClient[]>([]);
  const [sites, setSites] = useState<BackendSite[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [success, setSuccess] = useState("");
  const [name, setName] = useState("");
  const [siteId, setSiteId] = useState("");
  const [status, setStatus] = useState("ACTIVE");

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const [clients, liveSites] = await Promise.all([getClients(), getSites()]);
      setItems(clients);
      setSites(liveSites);
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    Promise.all([getClients(), getSites()])
      .then(([liveClients, liveSites]) => {
        setItems(liveClients);
        setSites(liveSites);
      })
      .catch((caught) => setError(toApiError(caught)))
      .finally(() => setLoading(false));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!siteId) {
      setError(new ApiError(400, "VALIDATION_ERROR", "Select a site for the client."));
      return;
    }
    setSubmitting(true);
    setError(null);
    setSuccess("");
    try {
      await createClient({ name: name.trim(), siteId: Number(siteId), status });
      setName("");
      setSuccess("Client created and saved by the backend.");
      await refresh();
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-stack">
      <PageHeading eyebrow="NETWORK INFRASTRUCTURE" title="Clients" description="Create and review live client records." />
      {error && <div className="inline-error" role="alert"><div><strong>Live API error</strong><p>{error.message}</p></div><button type="button" onClick={() => void refresh()}>Retry</button></div>}
      {success && <div className="inline-success" role="status"><span>{success}</span><button type="button" aria-label="Dismiss" onClick={() => setSuccess("")}>×</button></div>}
      <section className="panel" style={{ padding: 16 }}>
        <div className="section-heading"><div><h2>New client</h2><p>A client must belong to an existing site.</p></div></div>
        <form className="form-grid" onSubmit={submit}>
          <label className="form-field"><span>Name *</span><input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Client name" /></label>
          <label className="form-field"><span>Site *</span><select required value={siteId} onChange={(event) => setSiteId(event.target.value)}><option value="">Select site</option>{sites.map((site) => <option key={site.id} value={site.id}>{site.name} (ID {site.id})</option>)}</select></label>
          <label className="form-field form-span"><span>Status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="ACTIVE">ACTIVE</option><option value="INACTIVE">INACTIVE</option></select></label>
          <div className="form-actions form-span"><button className="button button-primary" type="submit" disabled={submitting}>{submitting ? "Saving…" : "Create client"}</button></div>
        </form>
      </section>
      <section className="panel inventory-panel">
        <div className="inventory-toolbar"><div><strong>{loading ? "Loading clients…" : `${items.length} client records`}</strong><span> / returned by the backend</span></div></div>
        {loading ? <div className="empty-state" role="status">Loading clients…</div> : items.length === 0 ? <EmptyState title="No client records" detail="Create the first client above." /> : (
          <div className="table-scroll"><table className="data-table"><thead><tr><th>ID</th><th>Name</th><th>Site ID</th><th>Status</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td className="mono">{item.id}</td><td><strong className="table-primary">{item.name}</strong></td><td>{item.siteId}</td><td>{item.status}</td></tr>)}</tbody></table></div>
        )}
      </section>
    </div>
  );
}
