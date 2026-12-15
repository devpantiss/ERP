import { useEffect, useState } from "react";
import { CalendarDays, Plus } from "lucide-react";
import { mockDb } from "../../mock-db";
import { readLeadWorkForEmployees } from "../ProjectLead/projectLeadMonitoringModel";
import { ClientEmptyState } from "./ClientPageHeader";
import PageHeading from "../../components/common/PageHeading";
import SlidePanel from "../../components/common/SlidePanel";
import { indiaToday } from "../../features/project-finance/projectFinanceModel";
import { assignedVisits, readClientVisitSchedules, saveClientVisitSchedule } from "./clientVisitSchedules";
import { getClientProjects, getStoredClient } from "./clientPortalData";

import VisitTable from "./VisitTable";

const scheduleField = "block w-full min-w-0 rounded-lg border border-[var(--role-line)] bg-[var(--role-surface)] px-3 py-2.5 text-[var(--role-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--role-accent)]";
const visitStatuses = new Set(["Scheduled", "Confirmed", "Completed", "Cancelled"]);

export default function ClientVisitPlanner() {
  const [, refresh] = useState(0);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const update = () => refresh((revision) => revision + 1);
    window.addEventListener("pantiss-project-lead-update", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("pantiss-project-lead-update", update);
      window.removeEventListener("storage", update);
    };
  }, []);

  const client = getStoredClient();
  const projects = getClientProjects(client.name).filter((project) => !client.projectIds || client.projectIds.includes(project.id));
  const canSchedule = projects.some(({ centers }) => centers.length > 0);
  let clientVisits = [];
  let schedulesUnavailable = false;
  try {
    clientVisits = assignedVisits(readClientVisitSchedules(client.id), projects);
  } catch {
    schedulesUnavailable = true;
  }
  const leads = Object.values(mockDb.employees.byId).filter((employee) =>
    employee.roleIds?.some((id) => mockDb.roles.byId[id]?.code === "PROJECT_HEAD"));
  const { records, errors } = readLeadWorkForEmployees(mockDb, leads, projects);
  const visits = [...records.filter(({ kind }) => kind === "visits"), ...clientVisits].filter((record) =>
    visitStatuses.has(record.status) && /^\d{4}-\d{2}-\d{2}$/.test(record.date) && Number.isFinite(Date.parse(record.date)));
  const scheduled = visits.filter((visit) => visit.status === "Scheduled")
    .sort((a, b) => a.date.localeCompare(b.date) || String(a.time || "").localeCompare(String(b.time || "")));
  const history = visits.filter((visit) => visit.status !== "Scheduled").sort((a, b) => b.date.localeCompare(a.date));

  function handleSchedule(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setError("");
    try {
      saveClientVisitSchedule({
        clientId: client.id, projects, centerId: fields.get("centerId"), date: fields.get("date"), time: fields.get("time"),
      });
      setOpen(false);
      setNotice("Visit schedule saved in this browser.");
    } catch (issue) {
      setError(issue.message);
    }
  }

  return <>
    <PageHeading title="Visit Planner" eyebrow="Compliances and Audit" description="View and plan visits for your assigned centers.">
      {canSchedule && <button type="button" className="client-button" onClick={() => { setError(""); setNotice(""); setOpen(true); }}><Plus size={16} aria-hidden="true" />Create schedule</button>}
    </PageHeading>
    {notice && <p role="status" className="mb-4 text-sm">{notice}</p>}
    {!projects.length ? <ClientEmptyState /> : <>
      {(errors.length > 0 || schedulesUnavailable) && <p role="status" className="mb-4 text-sm text-[var(--role-muted)]">Some saved visits could not be loaded.</p>}
      {visits.length ? <div className="grid grid-cols-1 gap-5">
        <VisitTable empty="No pending schedules." heading="Scheduled visits" items={scheduled} projects={projects} />
        <VisitTable empty="Confirmed, completed and cancelled visits will appear here." heading="Visit history" items={history} projects={projects} />
      </div> : <section className="client-empty-state">
        <CalendarDays size={32} aria-hidden="true" />
        <h2>{errors.length || schedulesUnavailable ? "No visits available" : "No visits recorded"}</h2>
        <p>{errors.length || schedulesUnavailable ? "Reload the page to try reading the schedule again." : "New schedules and visits recorded by your Project Head appear here."}</p>
      </section>}
    </>}
    {open && <SlidePanel open managedFocus portal title="Create visit schedule" onClose={() => setOpen(false)}>
      <form className="client-visit-schedule-form grid gap-5" onSubmit={handleSchedule}>
        <label className="grid min-w-0 gap-2 text-sm">Training center
          <select className={scheduleField} name="centerId" required defaultValue="">
            <option value="" disabled>Choose a center</option>
            {projects.filter(({ centers }) => centers.length > 0).map((project) => <optgroup key={project.id} label={project.name}>
              {project.centers.map((center) => <option key={center.id} value={center.id}>{center.name}</option>)}
            </optgroup>)}
          </select>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid min-w-0 gap-2 text-sm">Date
            <input className={scheduleField} name="date" type="date" min={indiaToday()} required />
          </label>
          <label className="grid min-w-0 gap-2 text-sm">Time (IST)
            <input className={scheduleField} name="time" type="time" required />
          </label>
        </div>
        {error && <p role="alert" className="text-sm text-[var(--workspace-danger)]">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--role-line)] pt-4">
          <button type="button" className="client-button" onClick={() => setOpen(false)}>Cancel</button>
          <button type="submit" className="client-button !border-[var(--role-primary)] !bg-[var(--role-primary)] !text-[var(--role-on-primary)]">Save schedule</button>
        </div>
      </form>
    </SlidePanel>}
  </>;
}
