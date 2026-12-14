import { useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowUpRight, Bell, CalendarDays, CheckCircle2, ChevronRight, CircleAlert, ClipboardCheck, Filter, Search, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import AuditTrail from "../common/AuditTrail";
import SlidePanel from "../common/SlidePanel";
import "./alertsWorkspace.css";

const missed = (alert) => ["Deadline missed", "Overdue"].includes(alert.severity);
const urgency = (alert) => missed(alert) ? 0 : alert.category === "Approval" ? 1 : 2;
const typeNames = { Approval: "Pending approvals", Staffing: "Staffing gaps", Invoice: "Tranche invoices", Delivery: "Delivery targets", Delay: "Schedule delays", Performance: "Employee performance" };
const roleNames = { vertical: "Vertical Head", project: "Project Head", center: "Center Incharge" };
const projectPaths = { vertical: "/super-admin/project-details", project: "/project-head/project-details", center: "/center-incharge/project-details" };
const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const timeFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const formatDate = (value) => value && Number.isFinite(Date.parse(value)) ? dateFormat.format(new Date(value)) : "No deadline";

function AlertStatus({ alert }) {
  return <span className="alerts-state" data-tone={alert.resolution ? "success" : missed(alert) ? "danger" : alert.category === "Approval" ? "review" : "warning"}>
    {alert.resolution ? "Resolved" : alert.severity}
  </span>;
}

export default function AlertsWorkspace({ alerts, resolvedAlerts, onResolve, embedded, projects, centers, level, storageUnavailable, selectedProjectId, userId }) {
  const [status, setStatus] = useState("open");
  const [category, setCategory] = useState("");
  const [severity, setSeverity] = useState("");
  const [projectId, setProjectId] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("priority");
  const [selectedId, setSelectedId] = useState(null);
  const [notice, setNotice] = useState(null);
  const queueHeading = useRef(null);

  useEffect(() => {
    if (notice) queueHeading.current?.focus();
  }, [notice]);

  const rows = status === "resolved" ? resolvedAlerts : alerts;
  const centerFor = (alert) => centers.find((center) => center.id === alert.centerId);
  const projectFor = (alert) => projects.find((project) => project.id === (alert.projectId || centerFor(alert)?.projectId));
  const search = query.trim().toLowerCase();
  const filtered = rows.filter((alert) => (!category || alert.category === category)
    && (!severity || (severity === "overdue" ? missed(alert) : !missed(alert)))
    && (!projectId || projectFor(alert)?.id === projectId)
    && `${alert.title} ${alert.detail} ${projectFor(alert)?.name || ""} ${centerFor(alert)?.name || ""}`.toLowerCase().includes(search))
    .sort((a, b) => (sort === "priority" ? urgency(a) - urgency(b) : 0)
      || (sort === "newest" ? (b.date || "").localeCompare(a.date || "") : (a.date || "9999").localeCompare(b.date || "9999")));

  const hasFilters = Boolean(category || severity || projectId || search);
  const selected = [...alerts, ...resolvedAlerts].find((alert) => alert.id === selectedId);
  const overdue = alerts.filter(missed).length;
  const approvalCount = alerts.filter((alert) => alert.category === "Approval").length;
  const summaries = [
    ["Open alerts", alerts.length, Bell, "open", "", ""],
    ["Overdue", overdue, CircleAlert, "open", "", "overdue"],
    ["Pending approvals", approvalCount, ClipboardCheck, "open", "Approval", ""],
    ["Resolved", resolvedAlerts.length, CheckCircle2, "resolved", "", ""],
  ];

  function reset() {
    setCategory("");
    setSeverity("");
    setProjectId("");
    setQuery("");
  }
  function switchQueue(queue, nextCategory = "", nextSeverity = "") {
    reset();
    setStatus(queue);
    setCategory(nextCategory);
    setSeverity(nextSeverity);
    setNotice(null);
  }

  const Heading = embedded ? "h2" : "h1";
  const projectPath = projectPaths[level];
  const selectedProject = projects.find((project) => project.id === selectedProjectId);

  return <section className={`lead-workspace alerts-workspace${embedded ? " alerts-embedded" : ""}`}>
    <header className="alerts-desk-heading">
      <div><Heading>{embedded ? "Project alerts" : "Alerts"}</Heading><p>{selectedProject?.name || `${roleNames[level]} · Assigned ${level === "center" ? "center" : "projects"}`}</p></div>
      {!embedded && <Link className="alerts-link" to={selectedProjectId ? `${projectPath}?projectId=${encodeURIComponent(selectedProjectId)}` : projectPath}>Project details <ArrowUpRight size={15} aria-hidden="true" /></Link>}
    </header>

    <div className="alerts-queue-metrics" role="group" aria-label="Filter by alert queue">
      {summaries.map(([label, count, Icon, queue, nextCategory, nextSeverity]) => <button key={label} type="button"
        aria-pressed={status === queue && category === nextCategory && severity === nextSeverity && !projectId && !search}
        data-tone={nextSeverity ? "danger" : nextCategory ? "review" : queue === "resolved" ? "success" : "neutral"}
        onClick={() => switchQueue(queue, nextCategory, nextSeverity)}>
        <span><Icon size={18} aria-hidden="true" />{label}</span><strong>{count}</strong>
      </button>)}
    </div>

    {storageUnavailable && <p className="alerts-data-warning" role="alert"><AlertTriangle size={17} aria-hidden="true" />Some saved visits and audits could not be read. Available alerts are shown.</p>}

    <section className="alerts-desk" aria-label="Alert queue">
      <div className="alerts-desk-heading">
        <div><h2 ref={queueHeading} tabIndex={-1}>{status === "resolved" ? "Resolved alerts" : "Open alerts"}</h2>
          <p role="status">{filtered.length} {filtered.length === 1 ? "alert" : "alerts"}{hasFilters ? ` of ${rows.length}` : ""}{notice ? ` · ${notice}` : ""}</p>
        </div>
        {hasFilters && <button type="button" onClick={reset}>Clear filters</button>}
      </div>
      <div className="alerts-filter-row">
        <label className="alerts-search"><span className="sr-only">Search alerts</span><Search size={17} aria-hidden="true" /><input type="search" placeholder="Search alerts…" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        <label>Type<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All types</option>{Object.entries(typeNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        {projects.length > 1 && <label>Project<select value={projectId} onChange={(event) => setProjectId(event.target.value)}><option value="">All projects</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>}
        <label>Urgency<select value={severity} onChange={(event) => setSeverity(event.target.value)}><option value="">All priorities</option><option value="overdue">Overdue</option><option value="followup">Other alerts</option></select></label>
        <label>Sort by<select value={sort} onChange={(event) => setSort(event.target.value)}><option value="priority">Priority first</option><option value="oldest">Oldest deadline</option><option value="newest">Latest deadline</option></select></label>
      </div>

      {filtered.length > 0 ? <table className="alerts-table" role="table">
        <caption className="sr-only">{status === "resolved" ? "Resolved alert queue" : "Open alert queue"}</caption>
        <thead role="rowgroup"><tr role="row">{["Alert", "Project / Center", "Priority", "Deadline", "Action"].map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody role="rowgroup">{filtered.map((alert) => <tr role="row" key={alert.id}>
          <th role="rowheader" scope="row" data-label="Alert"><small>{typeNames[alert.category] || alert.category}</small><span>{alert.title}</span></th>
          <td role="cell" data-label="Project / Center">{projectFor(alert)?.name || "Assigned scope"}{centerFor(alert) && <small>{centerFor(alert).name}</small>}</td>
          <td role="cell" data-label="Priority"><AlertStatus alert={alert} /></td>
          <td role="cell" data-label="Deadline">{formatDate(alert.date)}</td>
          <td role="cell" data-label="Action"><button type="button" className="alerts-detail-button" aria-label={`View alert: ${alert.title}`} onClick={() => { setNotice(null); setSelectedId(alert.id); }}>View details <ChevronRight size={15} aria-hidden="true" /></button></td>
        </tr>)}</tbody>
      </table> : <div className="alerts-empty">
        {hasFilters ? <Filter size={28} aria-hidden="true" /> : <ShieldCheck size={28} aria-hidden="true" />}
        <h3>{hasFilters ? "No alerts match your filters" : status === "resolved" ? "No manually resolved alerts" : "No open alerts"}</h3>
        <p>{hasFilters ? "Clear filters to return to the full queue." : status === "resolved" ? "Alerts resolved with a note appear here." : "There are no open alerts in your scope."}</p>
      </div>}
    </section>

    {!embedded && <details className="alerts-rules"><summary>How alerts are flagged</summary><div>
      <p>Invoice warnings use the current handoff deadline. Completing the handoff clears the flag.</p>
      <p>Delivery and schedule alerts flag delays, missing milestones and overdue actions.</p>
      <p>Attendance below 70% in the last complete week and recent reviews below 60% prompt follow-up.</p>
    </div></details>}

    {selected && <AlertDetails key={selected.id} alert={selected} project={projectFor(selected)} center={centerFor(selected)} actorLabel={roleNames[level]} userId={userId}
      onClose={() => setSelectedId(null)} onResolve={(reason) => {
        onResolve(selected, reason);
        setSelectedId(null);
        setNotice(reason === null ? "Alert reopened in the Open alerts queue" : "Resolution saved");
      }} />}
  </section>;
}

function AlertDetails({ alert, project, center, actorLabel, userId, onClose, onResolve }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  function change(reason) {
    try { onResolve(reason); }
    catch (issue) { setError(issue.message || "The change could not be saved."); }
  }

  return <SlidePanel open managedFocus portal title="Alert details" width="lg" onClose={onClose}>
    <div className="alerts-detail">
      <header><p>{typeNames[alert.category] || alert.category}</p><AlertStatus alert={alert} /><h2>{alert.title}</h2></header>
      <dl className="alerts-detail-context">
        <div><dt>Project</dt><dd>{project?.name || "Assigned scope"}</dd></div>
        <div><dt>Center</dt><dd>{center?.name || "Project-wide"}</dd></div>
        <div><dt><CalendarDays size={14} aria-hidden="true" />Deadline</dt><dd>{formatDate(alert.date)}</dd></div>
      </dl>
      <section><h3>Why this was flagged</h3><p>{alert.detail}</p></section>
      {error && <p className="alerts-data-warning" role="alert">{error}</p>}
      {alert.href ? <section className="alerts-resolution">
        <h3>Resolve in workflow</h3>
        <p>Complete the required action in the linked workflow. This alert clears when the source record is updated.</p>
        <Link className="alerts-primary" to={alert.href}>{alert.category === "Approval" ? "Open approval" : "Open workflow"} <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </section> : alert.resolution ? <section className="alerts-resolution">
        <h3>Reopen alert</h3><p>Return this alert to the open queue. Its resolution stays in the audit trail.</p>
        <button type="button" className="alerts-primary" onClick={() => change(null)}>Reopen alert</button>
      </section> : <form className="alerts-resolution" onSubmit={(event) => { event.preventDefault(); change(note); }}>
        <h3>Resolve alert</h3>
        <label>Resolution note<textarea required rows={4} value={note} placeholder="Record the action taken…" onChange={(event) => { setNote(event.target.value); setError(""); }} /></label>
        <button type="submit" className="alerts-primary" disabled={!note.trim()}><CheckCircle2 size={16} aria-hidden="true" /> Save resolution</button>
      </form>}
      {alert.history?.length > 0 && <AuditTrail compact entries={alert.history.map((entry) => ({
        action: entry.action, actor: entry.actorId === userId ? actorLabel : entry.actorId,
        timestamp: Number.isFinite(Date.parse(entry.at)) ? timeFormat.format(new Date(entry.at)) : "",
        note: entry.note,
      }))} />}
    </div>
  </SlidePanel>;
}
