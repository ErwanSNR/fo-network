"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ApiError, toApiError } from "@/lib/api/errors";
import {
  createCable,
  getCableDetail,
  getCables,
  getClosures,
  getSites,
} from "@/lib/api/client";
import type {
  BackendCable,
  BackendCableDetail,
  BackendClosure,
  BackendSite,
} from "@/lib/api/backend-contract";
import {
  formatCableEnd,
  sortCables,
  type CableSortField,
} from "@/features/inventory/cable-inventory-model";
import { EmptyState, PageHeading, SearchBox } from "@/components/ui";

function CableError({
  error,
  onRetry,
}: {
  error: ApiError;
  onRetry?: () => void;
}) {
  return (
    <div className="inline-error" role="alert">
      <div>
        <strong>
          {error.code === "UNAUTHORIZED"
            ? "Sign in required"
            : error.code === "FORBIDDEN"
              ? "Access denied"
              : "Cable data unavailable"}
        </strong>
        <p>{error.message}</p>
        {error.code === "UNAUTHORIZED" && (
          <Link className="text-link" href="/login">
            Sign in
          </Link>
        )}
      </div>
      {onRetry && (
        <button className="button button-secondary" onClick={onRetry} type="button">
          Retry
        </button>
      )}
    </div>
  );
}

function endpointFor(cable: BackendCable, label: "A" | "B"): string {
  const end = cable.ends.find((item) => item.endLabel === label);
  return end ? formatCableEnd(end) : "No endpoint record";
}

function lengthLabel(lengthM: number | null): string {
  return lengthM === null ? "Not recorded" : `${lengthM.toLocaleString()} m`;
}

export default function CableInventoryPage() {
  const [sites, setSites] = useState<BackendSite[]>([]);
  const [closures, setClosures] = useState<BackendClosure[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<ApiError | null>(null);
  const [createSuccess, setCreateSuccess] = useState("");
  const [creating, setCreating] = useState(false);
  const [cableCode, setCableCode] = useState("");
  const [cableName, setCableName] = useState("");
  const [cableType, setCableType] = useState("UNDERGROUND");
  const [tubeCount, setTubeCount] = useState("1");
  const [coresPerTube, setCoresPerTube] = useState("12");
  const [lengthM, setLengthM] = useState("");
  const [endAType, setEndAType] = useState("site");
  const [endAId, setEndAId] = useState("");
  const [endBType, setEndBType] = useState("site");
  const [endBId, setEndBId] = useState("");
  const [items, setItems] = useState<BackendCable[]>([]);
  const [search, setSearch] = useState("");
  const [settledSearch, setSettledSearch] = useState("");
  const [sort, setSort] = useState<{
    field: CableSortField;
    direction: "asc" | "desc";
  }>({ field: "code", direction: "asc" });
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<ApiError | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedDetail, setSelectedDetail] =
    useState<BackendCableDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<ApiError | null>(null);
  const [listAttempt, setListAttempt] = useState(0);
  const [detailAttempt, setDetailAttempt] = useState(0);
  const listController = useRef<AbortController | null>(null);
  const detailController = useRef<AbortController | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setSettledSearch(search.trim()),
      250,
    );
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    Promise.all([getSites(), getClosures()])
      .then(([liveSites, liveClosures]) => {
        setSites(liveSites);
        setClosures(liveClosures);
      })
      .catch((caught) => setCreateError(toApiError(caught)));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    listController.current = controller;

    getCables(settledSearch, controller.signal)
      .then((cables) => {
        setItems(cables);
        setAuthenticated(true);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const apiError = toApiError(error);
        setListError(apiError);
        if (apiError.status === 401) {
          setAuthenticated(false);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => {
      controller.abort();
      if (listController.current === controller) listController.current = null;
    };
  }, [listAttempt, settledSearch]);

  useEffect(() => {
    if (selectedId === null) {
      return;
    }

    const controller = new AbortController();
    detailController.current = controller;

    getCableDetail(selectedId, controller.signal)
      .then(setSelectedDetail)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setDetailError(toApiError(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailLoading(false);
      });

    return () => {
      controller.abort();
      if (detailController.current === controller) detailController.current = null;
    };
  }, [detailAttempt, selectedId]);

  const visible = useMemo(
    () => sortCables(items, sort.field, sort.direction),
    [items, sort],
  );
  const selectedSummary = items.find((cable) => cable.id === selectedId);

  function changeSort(field: CableSortField) {
    setSort((current) => ({
      field,
      direction:
        current.field === field && current.direction === "asc"
          ? "desc"
          : "asc",
    }));
  }

  function openDetails(id: number) {
    setSelectedId(id);
    setSelectedDetail(null);
    setDetailError(null);
    setDetailLoading(true);
  }

  function closeDetails() {
    setSelectedId(null);
    setSelectedDetail(null);
    setDetailError(null);
    setDetailLoading(false);
  }

  function retryList() {
    setListError(null);
    setLoading(true);
    setListAttempt((attempt) => attempt + 1);
  }

  function retryDetails() {
    setDetailError(null);
    setDetailLoading(true);
    setDetailAttempt((attempt) => attempt + 1);
  }

  async function submitCable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!endAId || !endBId) {
      setCreateError(new ApiError(400, "VALIDATION_ERROR", "Both cable endpoints must reference a site or closure."));
      return;
    }
    setCreating(true);
    setCreateError(null);
    setCreateSuccess("");
    try {
      await createCable({
        code: cableCode.trim(),
        name: cableName.trim(),
        cableType,
        tubeCount: Number(tubeCount),
        coresPerTube: Number(coresPerTube),
        ...(lengthM.trim() ? { lengthM: Number(lengthM) } : {}),
        endA: endAType === "site" ? { siteId: Number(endAId) } : { closureId: Number(endAId) },
        endB: endBType === "site" ? { siteId: Number(endBId) } : { closureId: Number(endBId) },
      });
      setCreateSuccess("Cable, tubes and cores created and saved by the backend.");
      setCableCode("");
      setCableName("");
      setLengthM("");
      setCreateOpen(false);
      setListAttempt((attempt) => attempt + 1);
    } catch (caught) {
      setCreateError(toApiError(caught));
    } finally {
      setCreating(false);
    }
  }

  const sortButton = (field: CableSortField, label: string) => (
    <button
      className="sort-button"
      type="button"
      onClick={() => changeSort(field)}
      aria-label={`Sort by ${label}`}
    >
      {label}
      <span aria-hidden="true">
        {sort.field === field
          ? sort.direction === "asc"
            ? "↑"
            : "↓"
          : "↕"}
      </span>
    </button>
  );

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="NETWORK INFRASTRUCTURE"
        title="Cable inventory"
        description="Create and review cable records from the FO Network backend."
        action={
          <>
            {authenticated && (
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setCreateOpen((open) => !open)}
              >
                {createOpen ? "Close form" : "+ Create cable"}
              </button>
            )}
          </>
        }
      />
      <div className="demo-notice" role="note">
        <span className="demo-notice-icon" aria-hidden="true">i</span>
        <span>
          Live API fields only. This page does not display cable area or
          cable-level operational status because the backend does not provide
          them.
        </span>
      </div>
      {createSuccess && <div className="inline-success" role="status"><span>{createSuccess}</span><button type="button" aria-label="Dismiss" onClick={() => setCreateSuccess("")}>×</button></div>}
      {createError && <div className="inline-error" role="alert"><div><strong>Cable form error</strong><p>{createError.message}</p></div></div>}
      {createOpen && (
        <section className="panel" style={{ padding: 16 }}>
          <div className="section-heading"><div><h2>New cable</h2><p>The backend creates tubes and cores automatically.</p></div></div>
          <form className="form-grid" onSubmit={submitCable}>
            <label className="form-field"><span>Cable code *</span><input required value={cableCode} onChange={(event) => setCableCode(event.target.value)} placeholder="KBL-001" /></label>
            <label className="form-field"><span>Cable name *</span><input required value={cableName} onChange={(event) => setCableName(event.target.value)} placeholder="Cable name" /></label>
            <label className="form-field"><span>Cable type *</span><select value={cableType} onChange={(event) => setCableType(event.target.value)}><option value="UNDERGROUND">UNDERGROUND</option><option value="AERIAL">AERIAL</option></select></label>
            <label className="form-field"><span>Tube count *</span><input required min="1" max="48" type="number" value={tubeCount} onChange={(event) => setTubeCount(event.target.value)} /></label>
            <label className="form-field"><span>Cores per tube *</span><input required min="1" max="24" type="number" value={coresPerTube} onChange={(event) => setCoresPerTube(event.target.value)} /></label>
            <label className="form-field"><span>Length (m)</span><input min="0" type="number" value={lengthM} onChange={(event) => setLengthM(event.target.value)} placeholder="Optional" /></label>
            <label className="form-field"><span>End A type *</span><select value={endAType} onChange={(event) => { setEndAType(event.target.value); setEndAId(""); }}><option value="site">Site</option><option value="closure">Closure</option></select></label>
            <label className="form-field"><span>End A reference *</span><select required value={endAId} onChange={(event) => setEndAId(event.target.value)}><option value="">Select {endAType}</option>{endAType === "site" ? sites.map((site) => <option key={site.id} value={site.id}>{site.name} (ID {site.id})</option>) : closures.map((closure) => <option key={closure.id} value={closure.id}>{closure.code} · {closure.name}</option>)}</select></label>
            <label className="form-field"><span>End B type *</span><select value={endBType} onChange={(event) => { setEndBType(event.target.value); setEndBId(""); }}><option value="site">Site</option><option value="closure">Closure</option></select></label>
            <label className="form-field"><span>End B reference *</span><select required value={endBId} onChange={(event) => setEndBId(event.target.value)}><option value="">Select {endBType}</option>{endBType === "site" ? sites.map((site) => <option key={site.id} value={site.id}>{site.name} (ID {site.id})</option>) : closures.map((closure) => <option key={closure.id} value={closure.id}>{closure.code} · {closure.name}</option>)}</select></label>
            <div className="form-actions form-span"><button className="button button-secondary" type="button" onClick={() => setCreateOpen(false)}>Cancel</button><button className="button button-primary" type="submit" disabled={creating}>{creating ? "Saving…" : "Create cable"}</button></div>
          </form>
        </section>
      )}
      <section className="panel inventory-panel">
        <div className="inventory-toolbar">
          <div>
            <strong>{loading ? "Loading cable records…" : `${visible.length} cable records`}</strong>
            {!loading && <span> / returned by the backend</span>}
          </div>
          <div className="toolbar-controls">
            <SearchBox
              value={search}
              onChange={(value) => {
                setSearch(value);
                setLoading(true);
                setListError(null);
              }}
              placeholder="Search cable code or name..."
            />
          </div>
        </div>
        {listError ? (
          <CableError
            error={listError}
            onRetry={retryList}
          />
        ) : loading ? (
          <div className="empty-state" role="status">
            Loading cable records…
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            title={settledSearch ? "No cables match this search" : "No cable records"}
            detail={
              settledSearch
                ? "Search is performed against backend cable code and name. Try another term or clear the search."
                : "The backend did not return any cable records."
            }
          />
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{sortButton("id", "Backend ID")}</th>
                  <th>{sortButton("code", "Cable code")}</th>
                  <th>{sortButton("name", "Cable name")}</th>
                  <th>{sortButton("cableType", "Type")}</th>
                  <th>{sortButton("coreCount", "Core capacity")}</th>
                  <th>{sortButton("tubeCount", "Tubes")}</th>
                  <th>End A</th>
                  <th>End B</th>
                  <th>{sortButton("lengthM", "Length")}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((cable) => (
                  <tr
                    key={cable.id}
                    onClick={() => openDetails(cable.id)}
                    className="clickable-row"
                  >
                    <td className="mono">{cable.id}</td>
                    <td className="mono">{cable.code}</td>
                    <td><strong className="table-primary">{cable.name}</strong></td>
                    <td>{cable.cableType}</td>
                    <td>{cable.coreCount} cores</td>
                    <td>{cable.tubeCount}</td>
                    <td>{endpointFor(cable, "A")}</td>
                    <td>{endpointFor(cable, "B")}</td>
                    <td>{lengthLabel(cable.lengthM)}</td>
                    <td>
                      <button
                        className="table-action"
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          openDetails(cable.id);
                        }}
                      >
                        Details <span aria-hidden="true">-&gt;</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="table-footnote">
          Live API integration. Cable creation is confirmed only after the backend
          response; tube and core records are generated by the backend.
        </div>
      </section>

      {selectedSummary && (
        <div
          className="drawer-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDetails();
          }}
        >
          <aside
            className="detail-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cable-detail-title"
          >
            <div className="drawer-header">
              <div>
                <span className="eyebrow">BACKEND CABLE RECORD</span>
                <button
                  className="icon-button drawer-close"
                  type="button"
                  aria-label="Close details"
                  onClick={closeDetails}
                >
                  ×
                </button>
              </div>
              <h2 id="cable-detail-title">
                {selectedDetail?.name ?? selectedSummary.name}
              </h2>
              <p className="mono">
                {selectedSummary.code} · Integer ID {selectedSummary.id}
              </p>
            </div>
            <div className="drawer-body">
              {detailLoading ? (
                <div className="empty-state" role="status">
                  Loading cable details…
                </div>
              ) : detailError ? (
                <CableError
                  error={detailError}
                  onRetry={retryDetails}
                />
              ) : selectedDetail ? (
                <>
                  <div className="detail-grid">
                    <div><span>Cable type</span><strong>{selectedDetail.cableType}</strong></div>
                    <div><span>Core capacity</span><strong>{selectedDetail.coreCount}</strong></div>
                    <div><span>Tube count</span><strong>{selectedDetail.tubeCount}</strong></div>
                    <div><span>Recorded length</span><strong>{lengthLabel(selectedDetail.lengthM)}</strong></div>
                    <div><span>Installed at</span><strong>{selectedDetail.installedAt ?? "Not recorded"}</strong></div>
                  </div>
                  <div className="drawer-section">
                    <h3>Recorded endpoints</h3>
                    {selectedDetail.ends.length ? (
                      selectedDetail.ends.map((end) => (
                        <div className="relationship-row" key={end.id}>
                          <span className="splice-mark">{end.endLabel}</span>
                          <div>
                            <strong>End {end.endLabel}</strong>
                            <small>{formatCableEnd(end)}</small>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="unknown-inline">No endpoint records returned.</div>
                    )}
                  </div>
                  <div className="drawer-section">
                    <h3>Tubes and cores</h3>
                    {selectedDetail.tubes.length ? (
                      selectedDetail.tubes.map((tube) => (
                        <div className="splice-record" key={tube.id}>
                          <div className="splice-heading">
                            <span className="splice-mark">T{tube.tubeNumber}</span>
                            <div>
                              <strong>{tube.color}</strong>
                              <small>{tube.coreCapacity} core capacity</small>
                            </div>
                          </div>
                          <div className="core-status-list">
                            {tube.cores.length ? (
                              tube.cores.map((core) => (
                                <span className="core-status-item" key={core.id}>
                                  Core {core.coreNumber}: {core.status}
                                </span>
                              ))
                            ) : (
                              <span className="unknown-inline compact">No core records returned.</span>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="unknown-inline">No tube records returned.</div>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
