import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CalendarDays, Clock, Plus, Video } from "lucide-react";
import PageHeading from "../../components/common/PageHeading";
import SlidePanel from "../../components/common/SlidePanel";
import { indiaToday } from "../project-finance/projectFinanceModel";
import { scheduleMeeting, validMeetLink } from "./meetingModel";
import { notifyMeetings, useMeetings } from "./useMeetings";

const primary = "inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--role-primary)] px-4 py-2.5 text-sm font-medium !text-[var(--role-on-primary)] hover:brightness-110";
const field = "block w-full min-w-0 rounded-lg border border-[var(--role-line)] bg-[var(--role-surface)] px-3 py-2.5 text-[var(--role-text)]";
const muted = "text-sm text-[var(--role-muted)]";
const dateFormat = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });

function ScheduleForm({ viewer, options, onClose, onSaved }) {
  const [kind, setKind] = useState("client");
  const [error, setError] = useState("");
  function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const invite = options.find((item) => `${item.projectId}:${item.clientId}` === fields.invite);
    try {
      scheduleMeeting({ ...fields, ...invite, kind }, viewer, options);
      notifyMeetings();
      onSaved();
    } catch (issue) {
      setError(issue.message);
    }
  }
  return <SlidePanel open managedFocus portal width="xl" title="Schedule meeting" onClose={onClose}>
    <form className="grid grid-cols-1 gap-4 text-sm [&_label]:grid [&_label]:min-w-0 [&_label]:gap-2" onSubmit={submit}>
      <fieldset>
        <legend className="mb-2">Meeting type</legend>
        <div className="grid grid-cols-2 gap-2">
          {["client", "internal"].map((value) => <label key={value} className="grid-cols-[auto_1fr] items-center rounded-xl border border-[var(--role-line)] p-3 has-checked:border-[var(--role-accent)] has-checked:bg-[var(--role-soft)]">
            <input type="radio" name="kind" value={value} checked={kind === value} onChange={() => { setKind(value); setError(""); }} />
            {value === "client" ? "Client meeting" : "Internal team meeting"}
          </label>)}
        </div>
        <p className={`mt-2 ${muted}`}>{kind === "client" ? "Only the selected client, assigned Project Head and Super Admin are invited." : "Only staff assigned to the selected project are invited."}</p>
      </fieldset>
      {kind === "client" ? <label key="client">Client and project
        <select required name="invite" defaultValue="" className={field}>
          <option disabled value="">{options.length ? "Choose a client and project" : "No assigned clients available"}</option>
          {options.map((item) => <option key={`${item.projectId}:${item.clientId}`} value={`${item.projectId}:${item.clientId}`}>{item.clientName} · {item.projectName}</option>)}
        </select>
      </label> : <label key="internal">Project
        <select required name="projectId" defaultValue="" className={field}>
          <option disabled value="">Choose a project</option>
          {viewer.projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>
      </label>}
      <label>Meeting title<input className={field} required maxLength={120} name="title" placeholder="e.g. Monthly progress review" /></label>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.3fr_1fr_1fr]">
        <label className="col-span-2 sm:col-span-1">Date<input className={field} required name="date" type="date" min={indiaToday()} /></label>
        <label>Start time (IST)<input className={field} required name="time" type="time" /></label>
        <label>Minutes<input className={field} required name="duration" type="number" min="1" max="1440" defaultValue="30" /></label>
      </div>
      <label>Google Meet link<input className={field} required name="link" type="url" placeholder="https://meet.google.com/abc-defg-hij" /></label>
      <label>Agenda<textarea className={field} required name="agenda" rows="4" maxLength={3000} placeholder="Topics, decisions and any preparation needed" /></label>
      {error && <p role="alert" className="text-[var(--workspace-danger)]">{error}</p>}
      <div className="flex justify-end gap-5 border-t border-[var(--role-line)] pt-4">
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="submit" className={primary}>Schedule meeting</button>
      </div>
    </form>
  </SlidePanel>;
}

function MeetingRow({ meeting, now }) {
  const { start, end, kind, title, agenda, projectName, clientName, link } = meeting;
  const ongoing = start <= now && end > now;
  return <article className="grid min-w-0 items-start gap-5 rounded-2xl border border-[var(--role-line)] bg-[var(--role-panel)] p-5 md:p-6 lg:grid-cols-[12rem_minmax(0,1fr)_auto]">
    <div className="grid gap-2 text-sm tabular-nums">
      <time dateTime={new Date(start).toISOString()} className="flex items-center gap-2 font-medium"><CalendarDays size={16} aria-hidden="true" />{dateFormat.format(start)}</time>
      <span className={`flex items-center gap-2 ${muted}`}><Clock size={16} aria-hidden="true" />{timeFormat.format(start)} IST · {(end - start) / 60000} min</span>
    </div>
    <div className="min-w-0 [overflow-wrap:anywhere]">
      <div className="text-xs font-medium text-[var(--role-accent)]">{meeting.demo ? "Demo · " : ongoing && "In progress · "}{kind === "internal" ? `Internal team meeting · ${projectName || "Unassigned"}` : `Client meeting · ${clientName} · ${projectName}`}</div>
      <h2 className="mt-1 text-lg font-semibold">{title}</h2>
      <p className={`mt-2 ${muted}`}>{kind === "client" ? "Super Admin, Project Head and client" : projectName ? "Project team" : "Organizer only"} · Hosted by Super Admin</p>
      <h3 className="mt-4 text-sm font-medium">Agenda</h3>
      <p className={`mt-1 whitespace-pre-wrap ${muted}`}>{agenda}</p>
    </div>
    {end > now && validMeetLink(link) && (
      <a className={`${primary} min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--role-accent)]`}
        href={link} target="_blank" rel="noopener noreferrer">
        <Video size={17} aria-hidden="true" />Join Meet
        <span className="sr-only"> for {title} · {projectName} (opens in a new tab)</span>
      </a>
    )}
  </article>;
}

export default function Meetings({ basePath }) {
  const { viewer, options, upcoming, past, unread, seenKey, error, now } = useMeetings(basePath);
  const [open, setOpen] = useState(false);
  const [params, setParams] = useSearchParams();
  const history = params.get("view") === "past";
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!unread?.length || history) return;
    try {
      localStorage.setItem(seenKey, JSON.stringify(upcoming.filter((item) => !item.demo).map((item) => item.id)));
      notifyMeetings();
    } catch {
      setNotice("Could not mark meeting invitations as read.");
    }
  }, [seenKey, unread, upcoming, history]);

  if (error) return <p role="alert">{error}</p>;
  if (!viewer) return <p>Sign in to this workspace to view invitations. <Link className="underline" to={basePath === "/client" ? "/client-login" : "/"}>Sign in</Link></p>;
  const admin = viewer.role === "SUPER_ADMIN";
  const items = history ? past : upcoming;
  return <>
    <PageHeading title="Meetings" eyebrow="Calendar" description="Review your invitations and join on Google Meet. All times are in IST.">
      {admin && <button type="button" className={primary} onClick={() => setOpen(true)}><Plus size={17} aria-hidden="true" />Schedule meeting</button>}
    </PageHeading>
    {notice && <p role="status" className="mb-4 text-sm">{notice}</p>}
    <div className="mb-5 flex gap-6 border-b border-[var(--role-line)]">
      {[false, true].map((previous) => <button key={String(previous)} type="button" aria-pressed={history === previous}
        onClick={() => setParams(previous ? { view: "past" } : {})} className="border-b-2 border-transparent px-1 pb-3 text-sm text-[var(--role-muted)] aria-pressed:border-[var(--role-accent)] aria-pressed:text-[var(--role-text)]">
        {previous ? `Past (${past.length})` : `Upcoming (${upcoming.length})`}
      </button>)}
    </div>
    <div className="grid grid-cols-1 gap-4">
      {items.length ? items.map((item) => <MeetingRow key={item.id} meeting={item} now={now} />) :
        <div className="grid justify-items-center gap-3 rounded-2xl border border-[var(--role-line)] bg-[var(--role-panel)] px-5 py-14 text-center">
          <CalendarDays size={30} className="text-[var(--role-accent)]" aria-hidden="true" />
          <h2>{history ? "No past meetings" : "No upcoming meetings"}</h2>
          <p className={muted}>{history ? "Ended meetings will appear here." : admin ? "Schedule a client or internal team meeting to get started." : "New invitations from the Super Admin will appear here."}</p>
        </div>}
    </div>
    {admin && open && <ScheduleForm viewer={viewer} options={options} onClose={() => setOpen(false)} onSaved={() => {
      setParams({}); setOpen(false); setNotice("Meeting scheduled. Invitations are available in this browser.");
    }} />}
  </>;
}
