import { useState } from "react";
import { CalendarDays, Download, FileText, Plus } from "lucide-react";
import SlidePanel from "../../components/common/SlidePanel";
import { mockDb } from "../../mock-db";
import { ProjectMetricCards } from "../project-details/ProjectDashboard";
import { demoProjectEvents } from "./demoProjectEvents";
import { clientEventRows, eventTypes, projectEventRows, summarizeRecordedEvents } from "./projectEventRows";
import { useProjectEventStore } from "./projectEventStore";

const clientEventTypes = [["all", "All events"], ...eventTypes];

export default function ProjectEventsTable({ projectId, centers, editable = false, clientView = false }) {
  const [type, setType] = useState(clientView ? "all" : "community");
  const [selected, setSelected] = useState(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const events = useProjectEventStore((state) => state.events);
  const save = useProjectEventStore((state) => state.save);
  const projectRows = projectEventRows(mockDb, projectId, centers.map((center) => center.id), events);
  const scopedRows = clientView ? clientEventRows(projectRows) : projectRows;
  const types = clientView ? clientEventTypes : eventTypes;
  const rows = [...scopedRows, ...demoProjectEvents(mockDb, projectId, centers)].filter((event) => type === "all" || event.kind === type);
  const typeLabel = types.find(([id]) => id === type)?.[1];
  const centerFor = (id) => centers.find((center) => center.id === id)?.name || "—";

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = form.get("title").trim();
    if (!title || !centers.some((center) => center.id === form.get("centerId"))) {
      setError("Enter an event title and select a center.");
      return;
    }
    try {
      save({ ...Object.fromEntries(form), id: crypto.randomUUID(), projectId, kind: type, title, documents: [] });
      setAdding(false);
    } catch {
      setError("The event could not be saved. Check browser storage and try again.");
    }
  }

  const table = (
    <section className="lead-workspace project-events enterprise-project-shell space-y-4 rounded-[26px] border border-white/10 p-5">
      {clientView ? <h2 className="text-lg font-semibold">Event activity</h2> : <header className="lead-header">
        <div><h2 className="text-xl font-semibold">Events</h2><p>{scopedRows.length} events · {centers.length === 1 ? centers[0].name : "All project centers"}</p></div>
        {editable && centers.length > 0 && ["parents", "other"].includes(type) && <button className="lead-primary" type="button" onClick={() => { setAdding(true); setError(""); }}><Plus size={16} />Record event</button>}
      </header>}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Event type">
        {types.map(([id, label]) => (
          <button key={id} type="button" onClick={() => setType(id)} aria-pressed={type === id}
            className="project-event-tab">
            <CalendarDays size={15} aria-hidden="true" />{label}
          </button>
        ))}
      </div>
      {rows.length ? <div className="monitoring-table">
        <table>
          <caption className="sr-only">{typeLabel}</caption>
          <thead><tr>{["Event", "Center / Batch", "Date", "Status", "Details"].map((label) => <th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>{rows.map((row) => <tr key={row.id}>
            <td><strong>{row.title}</strong>{row.demo && <small>Sample event</small>}{row.owner && <small>{row.owner}</small>}{row.location && <small>{row.location}</small>}</td>
            <td>{centerFor(row.centerId)}{row.batchId && <small>{mockDb.batches.byId[row.batchId]?.code}</small>}</td>
            <td>{row.date || "—"}</td>
            <td><span className="lead-status">{eventStatus(row.status)}</span></td>
            <td><button type="button" aria-label={`View details for ${row.title}`} onClick={() => setSelected(row)}><FileText size={14} />View details</button></td>
          </tr>)}</tbody>
        </table>
      </div> : <p className="lead-notice">No {type === "all" ? "events" : typeLabel.toLowerCase()} recorded in this view.</p>}
      {selected && (
        <SlidePanel open managedFocus portal onClose={() => setSelected(null)} title="Event Details" width="lg">
          <EventDetails event={selected} centerName={centerFor(selected.centerId)} clientView={clientView} />
        </SlidePanel>
      )}
      {adding && <SlidePanel open managedFocus portal onClose={() => setAdding(false)} title={`Record event · ${typeLabel}`} width="lg">
        <form className="lead-workspace financial-form" onSubmit={submit}>
          <label>Title<input name="title" required /></label>
          <label>Center<select name="centerId" required>{centers.map((center) => <option value={center.id} key={center.id}>{center.name}</option>)}</select></label>
          <label>Date<input type="date" name="date" required /></label>
          <label>Status<select name="status"><option>Scheduled</option><option>Completed</option><option>Cancelled</option></select></label>
          <label>Location<input name="location" /></label>
          <label>Notes<textarea name="notes" /></label>
          {error && <p role="alert" className="lead-error">{error}</p>}
          <button type="submit" className="lead-primary">Save event</button>
        </form>
      </SlidePanel>}
    </section>
  );

  return clientView ? <><ClientEventMetrics rows={scopedRows} />{table}</> : table;
}

function ClientEventMetrics({ rows }) {
  const { recorded, scheduled, completed, centers } = summarizeRecordedEvents(rows);
  return <ProjectMetricCards label="Event metrics" cards={[
    { title: "Recorded events", value: recorded },
    { title: "Scheduled", value: scheduled },
    { title: "Completed", value: completed, tone: "positive" },
    { title: "Centers with events", value: centers },
  ]} />;
}

function eventStatus(status) {
  return status ? status.replaceAll("_", " ").toLowerCase().replace(/^./, (letter) => letter.toUpperCase()) : "Recorded";
}

function EventDetails({ event, centerName, clientView }) {
  const category = eventTypes.find(([kind]) => kind === event.kind)?.[1];
  const fields = [
    ["Center", centerName], ["Batch", mockDb.batches.byId[event.batchId]?.code],
    ["Event date", event.date], ["Location", event.location], ["Organizer", event.owner],
    ["Participants", event.participants], ["Participation", event.details],
  ];

  return (
    <div className={clientView ? "client-event-details space-y-5" : "space-y-5"}>
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-400">{category}{event.demo ? " · Sample event" : ""}</p>
          <span className="rounded-full border border-[var(--role-line)] bg-[var(--role-soft)] px-2.5 py-1 text-xs text-[var(--role-accent)]">{eventStatus(event.status)}</span>
        </div>
        <h3 className="mt-2 text-lg font-semibold text-white">{event.title}</h3>
      </div>
      <section className="rounded-xl border border-white/10 bg-white/[0.03] p-4" aria-label="Event information">
        <h4 className="text-sm font-semibold">Overview</h4>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          {fields.filter(([, value]) => value !== undefined && value !== null && value !== "").map(([label, value]) => (
            <div className="min-w-0" key={label}><dt className="text-xs text-slate-400">{label}</dt><dd className="mt-1 break-words">{value}</dd></div>
          ))}
        </dl>
      </section>
      {event.notes && !clientView && <section className="rounded-xl border border-white/10 bg-white/[0.03] p-4" aria-label="Event notes">
        <h4 className="text-sm font-semibold">Notes</h4><p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-300">{event.notes}</p>
      </section>}
      {!clientView && <section className="rounded-xl border border-white/10 bg-white/[0.03] p-4" aria-label="Event evidence">
        <h4 className="text-sm font-semibold">Evidence</h4>
        {event.documents?.length ? <ul className="mt-2 divide-y divide-white/10">
          {event.documents.map((item) => <li key={item.key}><a className="inline-flex min-h-11 items-center gap-2 text-sm underline" href={item.url} download={item.name}><Download size={15} aria-hidden="true" />{item.label}</a></li>)}
        </ul> : <p className="mt-2 text-sm text-slate-400">No evidence linked.</p>}
      </section>}
    </div>
  );
}
