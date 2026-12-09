"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ApiError, toApiError } from "@/lib/api/errors";
import {
  getCableDetail,
  getCables,
  logout,
} from "@/lib/api/client";
import type {
  BackendCable,
  BackendCableDetail,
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
  const [logoutError, setLogoutError] = useState<ApiError | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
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

  async function signOut() {
    setLoggingOut(true);
    setLogoutError(null);
    listController.current?.abort();
    detailController.current?.abort();
    setLoading(false);
    try {
      await logout();
      setAuthenticated(false);
      setItems([]);
      closeDetails();
      setListError(
        new ApiError(401, "UNAUTHORIZED", "Sign in to view cable inventory."),
      );
    } catch (error) {
      setLogoutError(toApiError(error));
      setListAttempt((attempt) => attempt + 1);
      if (selectedId !== null) {
        setDetailLoading(true);
        setDetailAttempt((attempt) => attempt + 1);
      }
    } finally {
      setLoggingOut(false);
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
        description="Read-only cable records from the FO Network backend."
        action={
          authenticated ? (
            <button
              className="button button-secondary"
              type="button"
              onClick={signOut}
              disabled={loggingOut}
            >
              {loggingOut ? "Signing out…" : "Sign out"}
            </button>
          ) : undefined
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
      {logoutError && <CableError error={logoutError} />}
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
          Read-only API integration. Cable, tube and core records are not created,
          edited or deleted from this page.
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
