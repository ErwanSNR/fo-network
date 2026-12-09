"use client";

import { useMemo, useState, type FormEvent } from "react";
import { cables as demoCables } from "@/mocks/network";
import type { CableRecord, OperationalStatus } from "@/types/frontend";
import { DemoNotice, EmptyState, PageHeading, SearchBox, StatusPill } from "@/components/ui";

type SortField = "id" | "name" | "type" | "area" | "coreCount" | "tubeCount" | "status";

const emptyCable: Omit<CableRecord, "id"> = {
  name: "",
  type: "Single-mode",
  area: "",
  startPoint: "",
  endPoint: "",
  lengthKm: 0,
  tubeCount: 1,
  coreCount: 12,
  status: "Unknown",
};

function CableForm({
  cable,
  onCancel,
  onSave,
}: {
  cable: CableRecord | null;
  onCancel: () => void;
  onSave: (values: Omit<CableRecord, "id">) => void;
}) {
  const [values, setValues] = useState<Omit<CableRecord, "id">>(
    cable ? { ...cable } : { ...emptyCable },
  );
  const update = <K extends keyof Omit<CableRecord, "id">>(
    key: K,
    value: Omit<CableRecord, "id">[K],
  ) => setValues((current) => ({ ...current, [key]: value }));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave(values);
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onCancel();
    }}>
      <section className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="cable-form-title">
        <div className="modal-heading"><div><span className="eyebrow">DEMO RECORD</span><h2 id="cable-form-title">{cable ? "Edit cable" : "Add cable"}</h2><p>Changes are stored only in this browser session.</p></div><button className="icon-button" type="button" onClick={onCancel} aria-label="Close form">×</button></div>
        <form className="form-grid" onSubmit={submit}>
          <label className="form-field form-span"><span>Cable name</span><input required value={values.name} onChange={(event) => update("name", event.target.value)} placeholder="e.g. East District Feeder" /></label>
          <label className="form-field"><span>Cable type</span><select value={values.type} onChange={(event) => update("type", event.target.value)}><option>Single-mode</option><option>Multi-mode</option><option>Armored single-mode</option></select></label>
          <label className="form-field"><span>Area</span><input required value={values.area} onChange={(event) => update("area", event.target.value)} placeholder="District or zone" /></label>
          <label className="form-field"><span>Start point</span><input required value={values.startPoint} onChange={(event) => update("startPoint", event.target.value)} placeholder="Origin" /></label>
          <label className="form-field"><span>End point</span><input required value={values.endPoint} onChange={(event) => update("endPoint", event.target.value)} placeholder="Destination" /></label>
          <label className="form-field"><span>Capacity (cores)</span><input type="number" min="1" required value={values.coreCount} onChange={(event) => update("coreCount", Number(event.target.value))} /></label>
          <label className="form-field"><span>Tube count</span><input type="number" min="1" required value={values.tubeCount} onChange={(event) => update("tubeCount", Number(event.target.value))} /></label>
          <label className="form-field"><span>Length (km)</span><input type="number" min="0" step="0.1" value={values.lengthKm} onChange={(event) => update("lengthKm", Number(event.target.value))} /></label>
          <label className="form-field"><span>Operational status</span><select value={values.status} onChange={(event) => update("status", event.target.value as OperationalStatus)}><option>Normal</option><option>Disrupted</option><option>Unknown</option></select></label>
          <div className="form-actions form-span"><button className="button button-secondary" type="button" onClick={onCancel}>Cancel</button><button className="button button-primary" type="submit">{cable ? "Save changes" : "Add cable"}</button></div>
        </form>
      </section>
    </div>
  );
}

export default function CableInventoryPage() {
  const [items, setItems] = useState<CableRecord[]>(demoCables);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All statuses");
  const [sort, setSort] = useState<{ field: SortField; direction: "asc" | "desc" }>({ field: "id", direction: "asc" });
  const [selected, setSelected] = useState<CableRecord | null>(null);
  const [editing, setEditing] = useState<CableRecord | null | undefined>(undefined);
  const [notice, setNotice] = useState("");

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items
      .filter((cable) => filter === "All statuses" || cable.status === filter)
      .filter((cable) => !query || [cable.id, cable.name, cable.area, cable.type, cable.startPoint, cable.endPoint].some((value) => value.toLowerCase().includes(query)))
      .sort((a, b) => {
        const left = a[sort.field];
        const right = b[sort.field];
        const result = typeof left === "number" && typeof right === "number"
          ? left - right
          : String(left).localeCompare(String(right));
        return sort.direction === "asc" ? result : -result;
      });
  }, [filter, items, search, sort]);

  function changeSort(field: SortField) {
    setSort((current) => ({
      field,
      direction: current.field === field && current.direction === "asc" ? "desc" : "asc",
    }));
  }

  function saveCable(values: Omit<CableRecord, "id">) {
    if (editing) {
      const updated = { ...values, id: editing.id };
      setItems((current) => current.map((item) => item.id === editing.id ? updated : item));
      setSelected(updated);
      setNotice(`${updated.id} updated in this session.`);
    } else {
      const added = { ...values, id: `CBL-D${String(items.length + 1).padStart(3, "0")}` };
      setItems((current) => [...current, added]);
      setSelected(added);
      setNotice(`${added.id} added to this session.`);
    }
    setEditing(undefined);
  }

  const sortButton = (field: SortField, label: string) => (
    <button className="sort-button" type="button" onClick={() => changeSort(field)}>{label}<span>{sort.field === field ? sort.direction === "asc" ? "↑" : "↓" : "↕"}</span></button>
  );

  return (
    <div className="page-stack">
      <PageHeading eyebrow="NETWORK INFRASTRUCTURE" title="Cable inventory" description="Review cable records, capacity, routes and operational status." action={<button className="button button-primary" onClick={() => setEditing(null)} type="button"><span className="button-plus">+</span> Add cable</button>} />
      <DemoNotice />
      {notice && <div className="inline-success" role="status">{notice}<button type="button" onClick={() => setNotice("")} aria-label="Dismiss message">×</button></div>}
      <section className="panel inventory-panel">
        <div className="inventory-toolbar">
          <div><strong>{visible.length} cable records</strong><span> / {items.length} total in this session</span></div>
          <div className="toolbar-controls">
            <SearchBox value={search} onChange={setSearch} placeholder="Search ID, name, area..." />
            <label className="filter-select"><span className="sr-only">Filter by operational status</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option>All statuses</option><option>Normal</option><option>Disrupted</option><option>Unknown</option></select></label>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr>
              <th>{sortButton("id", "Cable ID")}</th><th>{sortButton("name", "Cable name")}</th><th>{sortButton("type", "Type")}</th><th>{sortButton("coreCount", "Capacity")}</th><th>{sortButton("tubeCount", "Tubes")}</th><th>{sortButton("area", "Route / area")}</th><th>{sortButton("status", "Status")}</th><th />
            </tr></thead>
            <tbody>{visible.map((cable) => (
              <tr key={cable.id} onClick={() => setSelected(cable)} className="clickable-row">
                <td className="mono">{cable.id}</td>
                <td><strong className="table-primary">{cable.name}</strong><small className="table-secondary">{cable.lengthKm.toFixed(1)} km</small></td>
                <td>{cable.type}</td><td>{cable.coreCount} cores</td><td>{cable.tubeCount} tubes</td><td><span className="table-primary">{cable.area}</span><small className="table-secondary">{cable.startPoint} → {cable.endPoint}</small></td>
                <td><StatusPill status={cable.status} /></td>
                <td><button className="table-action" type="button" onClick={(event) => { event.stopPropagation(); setSelected(cable); }}>Details <span aria-hidden="true">-&gt;</span></button></td>
              </tr>
            ))}</tbody>
          </table>
          {visible.length === 0 && <EmptyState title="No cable records found" detail="Try another search or clear the selected status filter." />}
        </div>
        <div className="table-footnote">All changes made with Add or Edit remain local to the current browser session.</div>
      </section>

      {selected && <div className="drawer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
        <aside className="detail-drawer" role="dialog" aria-modal="true" aria-labelledby="cable-detail-title">
          <div className="drawer-header"><div><span className="eyebrow">CABLE RECORD</span><button className="icon-button drawer-close" type="button" aria-label="Close details" onClick={() => setSelected(null)}>×</button></div><h2 id="cable-detail-title">{selected.name}</h2><p className="mono">{selected.id}</p></div>
          <div className="drawer-body">
            <div className="drawer-status"><span>Operational status</span><StatusPill status={selected.status} /></div>
            <div className="detail-grid"><div><span>Cable type</span><strong>{selected.type}</strong></div><div><span>Area</span><strong>{selected.area}</strong></div><div><span>Core capacity</span><strong>{selected.coreCount} cores</strong></div><div><span>Tube count</span><strong>{selected.tubeCount}</strong></div><div><span>Recorded length</span><strong>{selected.lengthKm.toFixed(1)} km</strong></div><div><span>Start point</span><strong>{selected.startPoint}</strong></div><div><span>End point</span><strong>{selected.endPoint}</strong></div></div>
            <div className="drawer-callout"><strong>Connection records</strong><p>Core-level connections are listed separately in Connections. Shared endpoint names or closure presence do not establish a splice.</p></div>
            <button type="button" className="button button-primary full-button" onClick={() => { setEditing(selected); setSelected(null); }}>Edit cable record</button>
          </div>
        </aside>
      </div>}
      {editing !== undefined && <CableForm cable={editing} onCancel={() => setEditing(undefined)} onSave={saveCable} />}
    </div>
  );
}
