"use client";

import { useEffect, useState } from "react";
import { ApiError, toApiError } from "@/lib/api/errors";
import { getSites, traceSites } from "@/lib/api/client";
import type { BackendSite } from "@/lib/api/backend-contract";
import { EmptyState, PageHeading } from "@/components/ui";

type TraceResult = {
  from: { id: number; name: string; type?: string };
  to: { id: number; name: string; type?: string };
  totalPaths: number;
  returnedPaths: number;
  paths: Array<{
    start: { type: string; location: { id: number; name: string } | null; message?: string };
    end: { type: string; location: { id: number; name: string } | null; message?: string };
    summary: { hopCount: number; cables: string[]; closures: string[]; spliceCount: number; totalLossDb: number; lossComplete: boolean; totalLengthM: number; lengthComplete: boolean; inUse: boolean; hasDamagedCore: boolean };
  }>;
};

export default function TracingPage() {
  const [sites, setSites] = useState<BackendSite[]>([]);
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [onlyInUse, setOnlyInUse] = useState(false);
  const [result, setResult] = useState<TraceResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    getSites()
      .then(setSites)
      .catch((caught) => setError(toApiError(caught)))
      .finally(() => setLoading(false));
  }, []);

  async function runTrace() {
    if (!fromId || !toId) {
      setError(new ApiError(400, "VALIDATION_ERROR", "Select both source and destination sites."));
      return;
    }
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      setResult(await traceSites(Number(fromId), Number(toId), onlyInUse) as TraceResult);
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="page-stack">
      <PageHeading eyebrow="NETWORK TOOLS" title="Network tracing" description="Trace routes using actual cable, closure and splice records." />
      {error && <div className="inline-error" role="alert"><div><strong>Live API error</strong><p>{error.message}</p></div></div>}
      <section className="panel" style={{ padding: 16 }}>
        <div className="section-heading"><div><h2>Trace between sites</h2><p>The backend follows recorded cores and splices; it does not infer missing relationships.</p></div></div>
        <div className="form-grid">
          <label className="form-field"><span>From site *</span><select value={fromId} onChange={(event) => setFromId(event.target.value)} disabled={loading}><option value="">Select source site</option>{sites.map((site) => <option key={site.id} value={site.id}>{site.name} (ID {site.id})</option>)}</select></label>
          <label className="form-field"><span>To site *</span><select value={toId} onChange={(event) => setToId(event.target.value)} disabled={loading}><option value="">Select destination site</option>{sites.map((site) => <option key={site.id} value={site.id}>{site.name} (ID {site.id})</option>)}</select></label>
          <label className="form-field form-span"><span><input type="checkbox" checked={onlyInUse} onChange={(event) => setOnlyInUse(event.target.checked)} /> Only in-use paths</span></label>
          <div className="form-actions form-span"><button className="button button-primary" type="button" onClick={() => void runTrace()} disabled={running || loading}>{running ? "Tracing…" : "Run trace"}</button></div>
        </div>
      </section>
      {result && (
        <section className="panel inventory-panel">
          <div className="inventory-toolbar"><div><strong>{result.totalPaths} paths found</strong><span> / {result.returnedPaths} returned</span></div></div>
          {result.paths.length === 0 ? <EmptyState title="No recorded path" detail="The backend found no complete path between the selected sites with the current records." /> : (
            <div className="table-scroll"><table className="data-table"><thead><tr><th>Start</th><th>End</th><th>Hops</th><th>Cables</th><th>Closures</th><th>Splices</th><th>In use</th><th>Length</th></tr></thead><tbody>{result.paths.map((path, index) => <tr key={index}><td>{path.start.location?.name ?? path.start.type}</td><td>{path.end.location?.name ?? path.end.type}</td><td>{path.summary.hopCount}</td><td>{path.summary.cables.join(", ")}</td><td>{path.summary.closures.join(", ")}</td><td>{path.summary.spliceCount}</td><td>{path.summary.inUse ? "Yes" : "No"}</td><td>{path.summary.lengthComplete ? `${path.summary.totalLengthM} m` : "Incomplete"}</td></tr>)}</tbody></table></div>
          )}
        </section>
      )}
    </div>
  );
}
