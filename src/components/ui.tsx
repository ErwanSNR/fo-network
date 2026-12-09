import type { ReactNode } from "react";
import type { OperationalStatus } from "@/types/frontend";

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="page-heading-action">{action}</div>}
    </div>
  );
}

export function DemoNotice({ children = "Demonstration data only. Values shown are fictional and are not Lintasarta infrastructure statistics." }: { children?: ReactNode }) {
  return (
    <div className="demo-notice" role="note">
      <span className="demo-notice-icon">i</span>
      <span>{children}</span>
    </div>
  );
}

export function StatusPill({ status }: { status: OperationalStatus | "Active" | "Pending" | "Available" | "Used" | "Reserved" | "Verified" | "Unverified" }) {
  const tone = status === "Normal" || status === "Active" || status === "Available" || status === "Verified"
    ? "good"
    : status === "Disrupted" || status === "Used"
      ? "warning"
      : status === "Unknown" || status === "Unverified"
        ? "muted"
        : "info";
  return <span className={`status-pill status-${tone}`}><span />{status}</span>;
}

export function MetricCard({
  label,
  value,
  detail,
  icon,
  tone = "blue",
}: {
  label: string;
  value: string | number;
  detail: string;
  icon: ReactNode;
  tone?: "blue" | "green" | "amber" | "slate";
}) {
  return (
    <div className="metric-card">
      <span className={`metric-icon metric-${tone}`}>{icon}</span>
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      <div className="metric-detail">{detail}</div>
    </div>
  );
}

export function SectionHeading({ title, detail, action }: { title: string; detail?: string; action?: ReactNode }) {
  return (
    <div className="section-heading">
      <div><h2>{title}</h2>{detail && <p>{detail}</p>}</div>
      {action}
    </div>
  );
}

export function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="empty-state"><span className="empty-icon">?</span><strong>{title}</strong><p>{detail}</p></div>;
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <label className="search-box">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </label>
  );
}
