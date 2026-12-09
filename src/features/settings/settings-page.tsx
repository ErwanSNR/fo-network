"use client";

import { useState } from "react";
import { DemoNotice, PageHeading, SectionHeading } from "@/components/ui";

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return <label className="toggle-control"><input type="checkbox" checked={checked} onChange={onChange} aria-label={label} /><span /></label>;
}

export default function SettingsPage() {
  const [compact, setCompact] = useState(false);
  const [showReferences, setShowReferences] = useState(true);

  return (
    <div className="page-stack">
      <PageHeading eyebrow="SYSTEM" title="Settings" description="Demo workspace preferences and environment information." />
      <DemoNotice />
      <div className="settings-grid">
        <section className="panel settings-panel">
          <SectionHeading title="Display preferences" detail="These controls update this page preview only." />
          <div className="setting-row"><div><strong>Compact data tables</strong><small>Reduce row height in the example preview below.</small></div><Toggle checked={compact} onChange={() => setCompact((value) => !value)} label="Toggle compact data tables" /></div>
          <div className="setting-row"><div><strong>Show relationship references</strong><small>Toggle the demo connection identifiers in the preview.</small></div><Toggle checked={showReferences} onChange={() => setShowReferences((value) => !value)} label="Toggle relationship references" /></div>
          <div className={`settings-preview${compact ? " compact" : ""}`}>
            <table className="data-table"><thead><tr><th>Network object</th><th>Relationship</th></tr></thead><tbody><tr><td>CBL-001</td><td>{showReferences ? "SPL-001 - explicit core splice" : "Recorded relationship"}</td></tr><tr><td>CLS-001</td><td>{showReferences ? "Cable presence only" : "Associated object"}</td></tr></tbody></table>
          </div>
          <div className="settings-notice" role="status">{compact || !showReferences ? "Preview preferences updated." : "Showing the standard preview."}</div>
        </section>
        <section className="panel settings-info-panel">
          <SectionHeading title="Environment" detail="Application information" />
          <div className="settings-info-list"><div><span>Application</span><strong>DATACORE</strong></div><div><span>Workspace</span><strong>Local demonstration</strong></div><div><span>Data source</span><strong>Fictional mock records</strong></div><div><span>Backend connection</span><strong>Not connected</strong></div><div><span>Database</span><strong>Not configured for this interface</strong></div></div>
          <div className="drawer-callout"><strong>Before operational use</strong><p>Connect an approved backend, map its API contract, and validate records with network operations teams. This interface does not persist data to a service.</p></div>
        </section>
      </div>
    </div>
  );
}
