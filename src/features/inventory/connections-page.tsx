"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ApiError, toApiError } from "@/lib/api/errors";
import {
  createSplice,
  getClosureCores,
  getClosures,
  getSplices,
} from "@/lib/api/client";
import type { BackendClosure, BackendSplice } from "@/lib/api/backend-contract";
import { EmptyState, PageHeading } from "@/components/ui";

type ClosureCore = {
  id: number;
  coreNumber: number;
  color: string;
  status: "FREE" | "USED" | "RESERVED" | "DAMAGED";
  spliceId: number | null;
};
type ClosureCoreData = {
  closure: { id: number; code: string; name: string };
  cables: Array<{
    endLabel: "A" | "B";
    cable: { id: number; code: string; name: string };
    tubes: Array<{ tubeNumber: number; color: string; cores: ClosureCore[] }>;
  }>;
};

export default function ConnectionsPage() {
  const [closures, setClosures] = useState<BackendClosure[]>([]);
  const [splices, setSplices] = useState<BackendSplice[]>([]);
  const [closureId, setClosureId] = useState("");
  const [coreAId, setCoreAId] = useState("");
  const [coreBId, setCoreBId] = useState("");
  const [spliceType, setSpliceType] = useState("FUSION");
  const [lossDb, setLossDb] = useState("");
  const [trayNo, setTrayNo] = useState("");
  const [note, setNote] = useState("");
  const [closureCoreData, setClosureCoreData] = useState<ClosureCoreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [success, setSuccess] = useState("");

  async function refreshSplices(selectedClosureId?: number) {
    setLoading(true);
    setError(null);
    try {
      setSplices(await getSplices(selectedClosureId));
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    Promise.all([getClosures(), getSplices()])
      .then(([liveClosures, liveSplices]) => {
        setClosures(liveClosures);
        setSplices(liveSplices);
      })
      .catch((caught) => setError(toApiError(caught)))
      .finally(() => setLoading(false));
  }, []);

  async function selectClosure(value: string) {
    setClosureId(value);
    setCoreAId("");
    setCoreBId("");
    setClosureCoreData(null);
    if (!value) {
      await refreshSplices();
      return;
    }
    const id = Number(value);
    setLoading(true);
    setError(null);
    try {
      const [cores, liveSplices] = await Promise.all([
        getClosureCores(id),
        getSplices(id),
      ]);
      setClosureCoreData(cores as ClosureCoreData);
      setSplices(liveSplices);
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setLoading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!closureId || !coreAId || !coreBId) {
      setError(new ApiError(400, "VALIDATION_ERROR", "Closure and both core IDs are required."));
      return;
    }
    setSubmitting(true);
    setError(null);
    setSuccess("");
    try {
      await createSplice({
        closureId: Number(closureId),
        coreAId: Number(coreAId),
        coreBId: Number(coreBId),
        spliceType,
        ...(lossDb ? { lossDb: Number(lossDb) } : {}),
        ...(trayNo ? { trayNo: Number(trayNo) } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      setCoreAId("");
      setCoreBId("");
      setLossDb("");
      setTrayNo("");
      setNote("");
      setSuccess("Splice created and saved by the backend.");
      await selectClosure(closureId);
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setSubmitting(false);
    }
  }

  const availableCores = closureCoreData?.cables.flatMap((cable) =>
    cable.tubes.flatMap((tube) =>
      tube.cores.map((core) => ({
        ...core,
        cable,
        tubeNumber: tube.tubeNumber,
        tubeColor: tube.color,
      })),
    ),
  ) ?? [];

  return (
    <div className="page-stack">
      <PageHeading eyebrow="NETWORK INFRASTRUCTURE" title="Core connections" description="Create and review live splice relationships." action={<Link className="button button-secondary" href="/trace">Open tracing</Link>} />
      {error && <div className="inline-error" role="alert"><div><strong>Live API error</strong><p>{error.message}</p></div><button type="button" onClick={() => closureId ? void selectClosure(closureId) : void refreshSplices()}>Retry</button></div>}
      {success && <div className="inline-success" role="status"><span>{success}</span><button type="button" aria-label="Dismiss" onClick={() => setSuccess("")}>×</button></div>}
      <section className="panel" style={{ padding: 16 }}>
        <div className="section-heading"><div><h2>New splice</h2><p>Both cores must terminate at the selected closure.</p></div></div>
        <form className="form-grid" onSubmit={submit}>
          <label className="form-field form-span"><span>Closure *</span><select required value={closureId} onChange={(event) => void selectClosure(event.target.value)}><option value="">Select closure</option>{closures.map((closure) => <option key={closure.id} value={closure.id}>{closure.code} · {closure.name}</option>)}</select></label>
          <label className="form-field"><span>Core A *</span><select required value={coreAId} onChange={(event) => setCoreAId(event.target.value)} disabled={!closureId}><option value="">Select core A</option>{availableCores.filter((core) => core.status !== "DAMAGED" && core.spliceId === null).map((core) => <option key={core.id} value={core.id}>{core.cable.cable.code} / T{core.tubeNumber} / C{core.coreNumber} / {core.status}</option>)}</select></label>
          <label className="form-field"><span>Core B *</span><select required value={coreBId} onChange={(event) => setCoreBId(event.target.value)} disabled={!closureId}><option value="">Select core B</option>{availableCores.filter((core) => core.status !== "DAMAGED" && core.spliceId === null).map((core) => <option key={core.id} value={core.id}>{core.cable.cable.code} / T{core.tubeNumber} / C{core.coreNumber} / {core.status}</option>)}</select></label>
          <label className="form-field"><span>Splice type</span><select value={spliceType} onChange={(event) => setSpliceType(event.target.value)}><option value="FUSION">FUSION</option><option value="MECHANICAL">MECHANICAL</option></select></label>
          <label className="form-field"><span>Loss (dB)</span><input min="0" step="0.01" type="number" value={lossDb} onChange={(event) => setLossDb(event.target.value)} placeholder="Optional" /></label>
          <label className="form-field"><span>Tray number</span><input min="1" type="number" value={trayNo} onChange={(event) => setTrayNo(event.target.value)} placeholder="Optional" /></label>
          <label className="form-field"><span>Note</span><input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Optional field note" /></label>
          <div className="form-actions form-span"><button className="button button-primary" type="submit" disabled={submitting || !closureId}>{submitting ? "Saving…" : "Create splice"}</button></div>
        </form>
      </section>
      <section className="panel inventory-panel">
        <div className="inventory-toolbar"><div><strong>{loading ? "Loading splices…" : `${splices.length} splice records`}</strong><span> / returned by the backend</span></div></div>
        {loading ? <div className="empty-state" role="status">Loading splices…</div> : splices.length === 0 ? <EmptyState title="No splice records" detail="Select a closure and create the first splice." /> : (
          <div className="table-scroll"><table className="data-table"><thead><tr><th>ID</th><th>Closure</th><th>Core A</th><th>Core B</th><th>Type</th><th>Loss</th><th>Tray</th></tr></thead><tbody>{splices.map((splice) => <tr key={splice.id}><td className="mono">{splice.id}</td><td><strong className="table-primary">{splice.closure.code}</strong></td><td>{splice.coreA.cable.code} / T{splice.coreA.tubeNumber} / C{splice.coreA.coreNumber}</td><td>{splice.coreB.cable.code} / T{splice.coreB.tubeNumber} / C{splice.coreB.coreNumber}</td><td>{splice.spliceType}</td><td>{splice.lossDb ?? "Not recorded"}</td><td>{splice.trayNo ?? "Not recorded"}</td></tr>)}</tbody></table></div>
        )}
      </section>
    </div>
  );
}
