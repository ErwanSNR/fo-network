"use client";

import { FormEvent, useEffect, useState } from "react";
import { ApiError, toApiError } from "@/lib/api/errors";
import { createClosure, getClosures, getSites } from "@/lib/api/client";
import type { BackendClosure, BackendSite } from "@/lib/api/backend-contract";
import { EmptyState, PageHeading } from "@/components/ui";

export default function LiveClosuresPage() {
  const [items, setItems] = useState<BackendClosure[]>([]);
  const [sites, setSites] = useState<BackendSite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [siteId, setSiteId] = useState("");
  const [closureType, setClosureType] = useState("");
  const [locationNote, setLocationNote] = useState("");

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const [closures, liveSites] = await Promise.all([getClosures(), getSites()]);
      setItems(closures);
      setSites(liveSites);
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    Promise.all([getClosures(), getSites()])
      .then(([liveClosures, liveSites]) => {
        setItems(liveClosures);
        setSites(liveSites);
      })
      .catch((caught) => setError(toApiError(caught)))
      .finally(() => setLoading(false));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess("");
    try {
      await createClosure({
        code: code.trim(),
        name: name.trim(),
        ...(siteId ? { siteId: Number(siteId) } : {}),
        ...(closureType.trim() ? { closureType: closureType.trim() } : {}),
        ...(locationNote.trim() ? { locationNote: locationNote.trim() } : {}),
      });
      setCode(""); setName(""); setClosureType(""); setLocationNote("");
      setSuccess("Closure created and saved by the backend.");
      await refresh();
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-stack">
      <PageHeading eyebrow="NETWORK INFRASTRUCTURE" title="Closures" description="Create and review live closure records used for splices." />
      {error && <div className="inline-error" role="alert"><div><strong>Live API error</strong><p>{error.message}</p></div><button type="button" onClick={() => void refresh()}>Retry</button></div>}
      {success && <div className="inline-success" role="status"><span>{success}</span><button type="button" aria-label="Dismiss" onClick={() => setSuccess("")}>×</button></div>}
      <section className="panel" style={{ padding: 16 }}>
        <div className="section-heading"><div><h2>New closure</h2><p>Code and name are required.</p></div></div>
        <form className="form-grid" onSubmit={submit}>
          <label className="form-field"><span>Code *</span><input required value={code} onChange={(event) => setCode(event.target.value)} placeholder="CL-001" /></label>
          <label className="form-field"><span>Name *</span><input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Closure name" /></label>
          <label className="form-field"><span>Site</span><select value={siteId} onChange={(event) => setSiteId(event.target.value)}><option value="">No site association</option>{sites.map((site) => <option key={site.id} value={site.id}>{site.name} (ID {site.id})</option>)}</select></label>
          <label className="form-field"><span>Closure type</span><input value={closureType} onChange={(event) => setClosureType(event.target.value)} placeholder="DOME / INLINE" /></label>
          <label className="form-field form-span"><span>Location note</span><input value={locationNote} onChange={(event) => setLocationNote(event.target.value)} placeholder="Field location description" /></label>
          <div className="form-actions form-span"><button className="button button-primary" type="submit" disabled={submitting}>{submitting ? "Saving…" : "Create closure"}</button></div>
        </form>
      </section>
      <section className="panel inventory-panel">
        <div className="inventory-toolbar"><div><strong>{loading ? "Loading closures…" : `${items.length} closure records`}</strong><span> / returned by the backend</span></div></div>
        {loading ? <div className="empty-state" role="status">Loading closures…</div> : items.length === 0 ? <EmptyState title="No closure records" detail="Create the first closure above." /> : (
          <div className="table-scroll"><table className="data-table"><thead><tr><th>ID</th><th>Code</th><th>Name</th><th>Type</th><th>Site ID</th><th>Location</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td className="mono">{item.id}</td><td className="mono">{item.code}</td><td><strong className="table-primary">{item.name}</strong></td><td>{item.closureType ?? "Not recorded"}</td><td>{item.siteId ?? "None"}</td><td>{item.locationNote ?? "Not recorded"}</td></tr>)}</tbody></table></div>
        )}
      </section>
    </div>
  );
}
