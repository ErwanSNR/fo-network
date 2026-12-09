import Link from "next/link";
import {
  activities,
  cables,
  clients,
  closures,
  coreAllocationSummary,
  totalCoreCapacity,
} from "@/mocks/network";
import { DemoNotice, MetricCard, PageHeading, SectionHeading, StatusPill } from "@/components/ui";

function TrendIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 17 10 11l4 4 6-8" /><path d="M15 7h5v5" /></svg>;
}

export default function DashboardPage() {
  const normalCables = cables.filter((cable) => cable.status === "Normal").length;
  const normalClosures = closures.filter((closure) => closure.status === "Normal").length;
  const allocation = coreAllocationSummary;

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="OVERVIEW"
        title="Dashboard"
        description="A clear view of your recorded fiber infrastructure."
        action={<span className="last-updated"><span className="live-dot" /> Demo workspace</span>}
      />
      <DemoNotice />

      <section className="metrics-grid" aria-label="Network summary">
        <MetricCard label="Total cables" value={cables.length} detail={`${normalCables} marked normal`} tone="blue" icon={<span className="metric-letter">C</span>} />
        <MetricCard label="Closures" value={closures.length} detail={`${normalClosures} marked normal`} tone="slate" icon={<span className="metric-letter">J</span>} />
        <MetricCard label="Total core capacity" value={totalCoreCapacity} detail="Sum of listed cable capacities" tone="blue" icon={<span className="metric-letter">F</span>} />
        <MetricCard label="Used listed cores" value={allocation.used} detail={`${Math.round((allocation.used / allocation.totalCoreRecords) * 100)}% of listed core records`} tone="green" icon={<span className="metric-letter">U</span>} />
        <MetricCard label="Available listed cores" value={allocation.available} detail={`${allocation.reserved} reserved · ${allocation.totalCoreRecords} listed records`} tone="amber" icon={<span className="metric-letter">A</span>} />
        <MetricCard label="Registered clients" value={clients.length} detail="Demo records" tone="slate" icon={<span className="metric-letter">CL</span>} />
      </section>

      <section className="dashboard-grid">
        <div className="panel activity-panel">
          <SectionHeading title="Recent activity" detail="Sample updates in this demonstration workspace" action={<span className="subtle-count">Last 24 hours</span>} />
          <div className="activity-list">
            {activities.map((activity) => (
              <div className="activity-row" key={activity.id}>
                <span className={`activity-marker activity-${activity.kind}`}><TrendIcon /></span>
                <div className="activity-copy"><strong>{activity.action}</strong><span>{activity.target} <span className="activity-separator">by</span> {activity.actor}</span></div>
                <time>{activity.occurredAt}</time>
              </div>
            ))}
          </div>
          <div className="panel-footer"><span>Activity shown is illustrative only.</span><Link href="/settings">About demo data</Link></div>
        </div>

        <div className="panel allocation-panel">
          <SectionHeading title="Core allocation" detail="Status distribution of explicitly listed core records" />
          <div className="allocation-total"><strong>{allocation.totalCoreRecords}</strong><span>listed core records</span></div>
          <div className="allocation-bar" aria-label="Allocation status distribution of listed core records">
            <span className="allocation-used" style={{ width: `${(allocation.used / allocation.totalCoreRecords) * 100}%` }} />
            <span className="allocation-available" style={{ width: `${(allocation.available / allocation.totalCoreRecords) * 100}%` }} />
            <span className="allocation-reserved" style={{ width: `${(allocation.reserved / allocation.totalCoreRecords) * 100}%` }} />
          </div>
          <div className="allocation-legend">
            <div><i className="legend-dot used" /><span>Used</span><strong>{allocation.used}</strong></div>
            <div><i className="legend-dot available" /><span>Available</span><strong>{allocation.available}</strong></div>
            <div><i className="legend-dot reserved" /><span>Reserved</span><strong>{allocation.reserved}</strong></div>
          </div>
          <Link className="text-link allocation-link" href="/connections">Explore core records <span aria-hidden="true">-&gt;</span></Link>
        </div>
      </section>

      <section className="panel infrastructure-panel">
        <SectionHeading title="Infrastructure summary" detail="Sample object records available in this workspace" action={<Link className="text-link" href="/cables">View cable inventory <span aria-hidden="true">-&gt;</span></Link>} />
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Network asset</th><th>Area</th><th>Capacity / connections</th><th>Status</th><th /></tr></thead>
            <tbody>
              {cables.slice(0, 3).map((cable) => (
                <tr key={cable.id}>
                  <td><div className="asset-cell"><span className="asset-icon cable-icon">C</span><span><strong>{cable.name}</strong><small>{cable.id} · {cable.type}</small></span></div></td>
                  <td>{cable.area}</td><td>{cable.coreCount} cores · {cable.tubeCount} tubes</td><td><StatusPill status={cable.status} /></td>
                  <td><Link className="table-link" href="/cables">View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="quick-links">
        <div><span className="quick-kicker">GET STARTED</span><h2>Continue with a network task</h2><p>Open a record set or trace a documented connection.</p></div>
        <div className="quick-link-actions">
          <Link href="/cables" className="quick-link"><span className="quick-icon">C</span><span><strong>Browse inventory</strong><small>Cables, closures and clients</small></span><b aria-hidden="true">-&gt;</b></Link>
          <Link href="/trace" className="quick-link"><span className="quick-icon quick-icon-trace">T</span><span><strong>Start network trace</strong><small>Follow an explicit core path</small></span><b aria-hidden="true">-&gt;</b></Link>
        </div>
      </section>
    </div>
  );
}
