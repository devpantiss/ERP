import { HeadingSymbol } from "../common/PageHeading";
import { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, ArrowUpRight, Bell, BellRing, CalendarDays, CheckCircle2, ChevronRight, CircleAlert, ClipboardCheck, Clock3, Filter, Layers, List, ReceiptText, Search, ShieldCheck, SlidersHorizontal, Target, TrendingDown, Users } from "lucide-react";
import { Link } from "react-router-dom";
import AuditTrail from "../common/AuditTrail";
import SlidePanel from "../common/SlidePanel";
import "./alertsWorkspace.css";

const missed = (alert) => ["Deadline missed", "Overdue"].includes(alert.severity);
const alertTone = alert => alert.resolution ? "emerald" : missed(alert) ? "red" : alert.category === "Approval" ? "amber" : "violet";
const urgency = (alert) => missed(alert) ? 0 : alert.category === "Approval" ? 1 : 2;
const typeNames = { Approval: "Pending approvals", Staffing: "Staffing gaps", Invoice: "Tranche invoices", Delivery: "Delivery targets", Delay: "Schedule delays", Performance: "Employee performance" };
const typeIcons = { Approval: ClipboardCheck, Staffing: Users, Invoice: ReceiptText, Delivery: Target, Delay: Clock3, Performance: TrendingDown };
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

function AlertRow({ alert, project, center, onView }) {
  const Icon = typeIcons[alert.category] || Bell;
  return <tr role="row">
    <th role="rowheader" scope="row">
      <div className="alerts-subject">
        <span className="crest-icon" data-tone={alertTone(alert)} aria-hidden="true"><Icon size={17} /></span>
        <div><span>{alert.title}</span><small>{alert.demo && <span className="alerts-demo-label">Demo</span>}{typeNames[alert.category] || alert.category}</small></div>
      </div>
    </th>
    <td role="cell" className="alerts-scope">{project?.name || "Assigned scope"}{center && <small>{center.name}</small>}</td>
    <td role="cell" className="alerts-priority"><AlertStatus alert={alert} /></td>
    <td role="cell" className="alerts-deadline">
      <span>{alert.date && <CalendarDays size={14} aria-hidden="true" />}{formatDate(alert.date)}</span>
    </td>
    <td role="cell" className="alerts-action">
      <button type="button" className="alerts-detail-button" aria-label={`View alert: ${alert.title} · ${center?.name || project?.name || "Assigned scope"}`} onClick={onView}>
        View details <ChevronRight size={15} aria-hidden="true" />
      </button>
    </td>
  </tr>;
}

function AlertList({ items, grouped, projectFor, centerFor, caption, onView }) {
  function renderTable(rows, label) {
    return <table className="alerts-table" role="table">
      <caption className="sr-only">{label}</caption>
      <thead role="rowgroup"><tr role="row">{["Alert", "Project / Center", "Priority", "Deadline", "Action"].map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody role="rowgroup">{rows.map((alert) => (
        <AlertRow key={alert.id} alert={alert} project={projectFor(alert)} center={centerFor(alert)}
          onView={() => onView(alert.id)} />
      ))}</tbody>
    </table>;
  }

  if (!grouped) return renderTable(items, caption);

  const groups = new Map();
  for (const alert of items) {
    if (!groups.has(alert.category)) groups.set(alert.category, []);
    groups.get(alert.category).push(alert);
  }
  return [...groups].map(([type, rows]) => {
    const Icon = typeIcons[type] || Bell;
    const label = typeNames[type] || type;
    return <details key={type} className="alerts-category">
      <summary>
        <Icon size={18} aria-hidden="true" />{label}
        <span>{rows.length}<span className="sr-only"> alerts</span></span>
        <ChevronRight size={17} aria-hidden="true" />
      </summary>
      {renderTable(rows, label)}
    </details>;
  });
}

export default function AlertsWorkspace({ alerts: open, resolvedAlerts: resolved, samples = [], onResolve, embedded, projects, centers, level, storageUnavailable, selectedProjectId, userId }) {
  const filterId = useId();
  const [grouped, setGrouped] = useState(false);
  const panelId = useId();
  const activeTab = grouped ? "category" : "all";
  const [includeDemo, setIncludeDemo] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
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

  const examples = includeDemo ? samples : [];
  const alerts = [...open, ...examples.filter((item) => !item.resolution)];
  const resolvedAlerts = [...resolved, ...examples.filter((item) => item.resolution)];
  const rows = status === "resolved" ? resolvedAlerts : alerts;
  const centerFor = (alert) => centers.find((center) => center.id === alert.centerId);
  const projectFor = (alert) => projects.find((project) => project.id === (alert.projectId || centerFor(alert)?.projectId));
  const search = query.trim().toLowerCase();
  const filtered = rows.filter((alert) => (!category || alert.category === category)
    && (!severity || (severity === "overdue" ? missed(alert) : !missed(alert)))
    && (!projectId || projectFor(alert)?.id === projectId)
    && `${alert.demo ? "demo " : ""}${alert.title} ${alert.detail} ${projectFor(alert)?.name || ""} ${centerFor(alert)?.name || ""}`.toLowerCase().includes(search))
    .sort((a, b) => (sort === "priority" ? urgency(a) - urgency(b) : 0)
      || (sort === "newest" ? (b.date || "").localeCompare(a.date || "") : (a.date || "9999").localeCompare(b.date || "9999")));

  const activeFilters = [
    typeNames[category],
    projectId && (projects.find((item) => item.id === projectId)?.name || "Selected project"),
    severity && (severity === "overdue" ? "Overdue" : "Other alerts"),
  ].filter(Boolean);
  const hasFilters = activeFilters.length > 0 || Boolean(search);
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
    <div className="alerts-title">
      {embedded ? <BellRing size={24} aria-hidden="true" /> : <HeadingSymbol icon={BellRing} />}
      <div><Heading>{embedded ? "Project alerts" : "Alerts"}</Heading><p>{selectedProject?.name || `${roleNames[level]} · Assigned ${level === "center" ? "center" : "projects"}`}</p></div>
      {!embedded && <Link className="alerts-link" to={selectedProjectId ? `${projectPath}?projectId=${encodeURIComponent(selectedProjectId)}` : projectPath}>Project details <ArrowUpRight size={15} aria-hidden="true" /></Link>}
    </div>

    {samples.length > 0 && <label className="alerts-demo-toggle">
      <input type="checkbox" checked={includeDemo} onChange={(event) => setIncludeDemo(event.target.checked)} />
      Include demo alerts
    </label>}

    <div className="alerts-queue-metrics" role="group" aria-label="Filter by alert queue">
      {summaries.map(([label, count, Icon, queue, nextCategory, nextSeverity]) => <button key={label} type="button"
        aria-pressed={status === queue && category === nextCategory && severity === nextSeverity && !projectId && !search}
        data-tone={nextSeverity ? "red" : nextCategory ? "amber" : queue === "resolved" ? "emerald" : "sky"}
        onClick={() => switchQueue(queue, nextCategory, nextSeverity)}>
        <span className="crest-icon" aria-hidden="true"><Icon size={20} /></span><span>{label}</span><strong>{count}</strong>
      </button>)}
    </div>

    {storageUnavailable && <p className="alerts-data-warning" role="alert"><AlertTriangle size={17} aria-hidden="true" />Some saved visits and audits could not be read. Available alerts are shown.</p>}

    <section className="alerts-desk" aria-label="Alert queue">
      <div className="alerts-tabs" role="tablist" aria-label="Alert view">
        {[["all", "All alerts", List], ["category", "By category", Layers]].map(([id, label, Icon]) => (
          <button key={id} type="button" role="tab" id={`${panelId}-${id}`} aria-controls={panelId}
            aria-selected={activeTab === id} tabIndex={activeTab === id ? 0 : -1}
            onClick={() => setGrouped(id === "category")}
            onKeyDown={(event) => {
              if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
              event.preventDefault();
              const next = event.key === "Home" ? false : event.key === "End" ? true : !grouped;
              const tabs = event.currentTarget.parentElement.children;
              tabs[next ? 1 : 0].focus();
              setGrouped(next);
            }}>
            <Icon size={16} aria-hidden="true" />{label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={panelId} aria-labelledby={`${panelId}-${activeTab}`}>
        <div className="alerts-toolbar">
          <label className="alerts-search">
            <span className="sr-only">Search alerts</span><Search size={17} aria-hidden="true" />
            <input type="search" placeholder="Search alerts, projects or centers" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <button type="button" aria-expanded={filtersOpen} aria-controls={filterId} onClick={() => setFiltersOpen(!filtersOpen)}>
            <SlidersHorizontal size={16} aria-hidden="true" />Filters{activeFilters.length > 0 && ` (${activeFilters.length})`}
          </button>
          <label><span className="sr-only">Sort by</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="priority">Priority first</option><option value="oldest">Oldest deadline</option><option value="newest">Latest deadline</option></select></label>
        </div>
        <div className="alerts-filter-row" id={filterId} hidden={!filtersOpen}>
          <label>Type<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All types</option>{Object.entries(typeNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          {projects.length > 1 && <label>Project<select value={projectId} onChange={(event) => setProjectId(event.target.value)}><option value="">All projects</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>}
          <label>Urgency<select value={severity} onChange={(event) => setSeverity(event.target.value)}><option value="">All priorities</option><option value="overdue">Overdue</option><option value="followup">Other alerts</option></select></label>
        </div>
        <div className="alerts-results">
          <h2 ref={queueHeading} tabIndex={-1}>{status === "resolved" ? "Resolved alerts" : "Open alerts"}</h2>
          <p role="status">
            <span>{filtered.length}{hasFilters && ` of ${rows.length}`}<span className="sr-only"> alerts</span></span>
            {activeFilters.length > 0 && activeFilters.join(" · ")}
            {notice && <strong>{notice}</strong>}
          </p>
          {hasFilters && <button type="button" onClick={reset}>Clear filters</button>}
        </div>

        {filtered.length > 0 ? <AlertList items={filtered} grouped={grouped} projectFor={projectFor} centerFor={centerFor}
          caption={status === "resolved" ? "Resolved alert queue" : "Open alert queue"}
          onView={(id) => { setNotice(null); setSelectedId(id); }} /> : <div className="alerts-empty">
          {hasFilters ? <Filter size={28} aria-hidden="true" /> : <ShieldCheck size={28} aria-hidden="true" />}
          <h3>{hasFilters ? "No alerts match your filters" : status === "resolved" ? "No manually resolved alerts" : "No open alerts"}</h3>
          <p>{hasFilters ? "Clear filters to return to the full queue." : status === "resolved" ? "Alerts resolved with a note appear here." : "There are no open alerts in your scope."}</p>
        </div>}
      </div>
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
      <header data-tone={alertTone(alert)}><p>{alert.demo && "Demo · "}{typeNames[alert.category] || alert.category}</p><AlertStatus alert={alert} /><h2>{alert.title}</h2></header>
      <dl className="alerts-detail-context">
        <div><dt>Project</dt><dd>{project?.name || "Assigned scope"}</dd></div>
        <div><dt>Center</dt><dd>{center?.name || "Project-wide"}</dd></div>
        <div><dt><CalendarDays size={14} aria-hidden="true" />Deadline</dt><dd>{formatDate(alert.date)}</dd></div>
      </dl>
      <section><h3>Why this was flagged</h3><p>{alert.detail}</p></section>
      {error && <p className="alerts-data-warning" role="alert">{error}</p>}
      {alert.demo ? <section className="alerts-resolution">
        <h3>Demo alert</h3>
        <p>{alert.resolution?.note || "This example is read-only. No action is required."}</p>
      </section> : alert.href ? <section className="alerts-resolution">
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
