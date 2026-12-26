import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, BellRing, CheckCircle2, ClockAlert, Flag, TriangleAlert } from "lucide-react";

const missed = alert => ["Deadline missed", "Overdue"].includes(alert.severity);
const filters = [
  { label: "Missed deadlines", icon: ClockAlert, tone: "red", match: missed },
  { label: "Warnings", icon: TriangleAlert, tone: "amber", match: alert => alert.severity === "Warning" },
  { label: "Performance flags", icon: Flag, tone: "violet", match: alert => alert.category === "Performance" },
];

export default function DashboardAlerts({ alerts, centers, href, scope, storageUnavailable }) {
  const [filter, setFilter] = useState(null);
  const matching = filter ? alerts.filter(filter.match) : alerts;
  const priority = [...matching].sort((a, b) => Number(missed(b)) - Number(missed(a))).slice(0, 5);

  return (
    <section className="lead-workspace monitoring-overall" aria-labelledby="overall-alerts-heading">
      <header className="signal-heading">
        <span className="crest-icon" data-tone="red"><BellRing size={22} aria-hidden="true" /></span>
        <div>
          <h2 id="overall-alerts-heading">Overall Alerts <span className="signal-total">{alerts.length}</span></h2>
          <p>{scope}</p>
        </div>
        <Link to={href}>View all alerts <ArrowUpRight size={15} aria-hidden="true" /></Link>
      </header>
      <div className="signal-filters" role="group" aria-label="Filter priority alerts">
        {filters.map(item => (
          <button type="button" key={item.label} data-tone={item.tone} aria-pressed={filter === item}
            onClick={() => setFilter(filter === item ? null : item)}>
            <item.icon size={17} aria-hidden="true" />
            <strong>{alerts.filter(item.match).length}</strong>
            <span>{item.label}</span>
          </button>
        ))}
      </div>
      <div key={filter?.label || "all"} className="dashboard-panel-scroll" role="region" aria-label="Dashboard alerts" tabIndex={0}>
        {storageUnavailable && <p className="lead-error" role="alert">Some local visit and audit records could not be read. Available alerts are shown below.</p>}
        <div className="signal-caption">
          <strong>{filter?.label || "Priority alerts"}</strong>
          <span aria-live="polite">{priority.length} of {matching.length}</span>
          {filter && <button type="button" onClick={() => setFilter(null)}>Clear filter</button>}
        </div>
        {priority.length ? (
          <ul className="signal-list">
            {priority.map(alert => (
              <li key={alert.id} data-tone={missed(alert) ? "red" : "amber"}>
                <div className="signal-meta">
                  <span>{alert.category} · {centers.find(center => center.id === alert.centerId)?.name || "Project-wide"}</span>
                  <strong>{alert.severity}</strong>
                </div>
                <h3>{alert.title}</h3>
                <p>{alert.detail}</p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="monitoring-overall-empty">
            <CheckCircle2 size={22} aria-hidden="true" />
            <h3>{filter ? "No alerts in this category" : "No exceptions flagged"}</h3>
          </div>
        )}
      </div>
    </section>
  );
}
