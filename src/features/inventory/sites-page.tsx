"use client";

import { FormEvent, useEffect, useState } from "react";
import { ApiError, toApiError } from "@/lib/api/errors";
import { createSite, getSites } from "@/lib/api/client";
import type { BackendSite } from "@/lib/api/backend-contract";
import { EmptyState, PageHeading } from "@/components/ui";

export default function SitesPage() {
  const [items, setItems] = useState<BackendSite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState("BUILDING");
  const [address, setAddress] = useState("");

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      setItems(await getSites());
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    getSites()
      .then(setItems)
      .catch((caught) => setError(toApiError(caught)))
      .finally(() => setLoading(false));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess("");
    try {
      await createSite({
        name: name.trim(),
        type,
        ...(address.trim() ? { address: address.trim() } : {}),
      });
      setName("");
      setAddress("");
      setSuccess("Site created and saved by the backend.");
      await refresh();
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-stack">
      <PageHeading eyebrow="NETWORK INFRASTRUCTURE" title="Sites" description="Create and review live site records used for cables and circuits." />
      {error && <div className="inline-error" role="alert"><div><strong>Live API error</strong><p>{error.message}</p></div><button type="button" onClick={() => void refresh()}>Retry</button></div>}
      {success && <div className="inline-success" role="status"><span>{success}</span><button type="button" aria-label="Dismiss" onClick={() => setSuccess("")}>×</button></div>}
      <section className="panel" style={{ padding: 16 }}>
        <div className="section-heading"><div><h2>New site</h2><p>Required fields are name and type.</p></div></div>
        <form className="form-grid" onSubmit={submit}>
          <label className="form-field"><span>Name *</span><input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Site name" /></label>
          <label className="form-field"><span>Type *</span><select value={type} onChange={(event) => setType(event.target.value)}><option>BUILDING</option><option>POP</option><option>ODC</option><option>ODP</option><option>OTHER</option></select></label>
          <label className="form-field form-span"><span>Address</span><input value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Optional address" /></label>
          <div className="form-actions form-span"><button className="button button-primary" type="submit" disabled={submitting}>{submitting ? "Saving…" : "Create site"}</button></div>
        </form>
      </section>
      <section className="panel inventory-panel">
        <div className="inventory-toolbar"><div><strong>{loading ? "Loading sites…" : `${items.length} site records`}</strong><span> / returned by the backend</span></div></div>
        {loading ? <div className="empty-state" role="status">Loading sites…</div> : items.length === 0 ? <EmptyState title="No site records" detail="Create the first site above." /> : (
          <div className="table-scroll"><table className="data-table"><thead><tr><th>ID</th><th>Name</th><th>Type</th><th>Address</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td className="mono">{item.id}</td><td><strong className="table-primary">{item.name}</strong></td><td>{item.type}</td><td>{item.address ?? "Not recorded"}</td></tr>)}</tbody></table></div>
        )}
      </section>
    </div>
  );
}
