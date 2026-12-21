import { useEffect, useState } from "react";
import { CalendarDays, CheckCircle2, Clock, Send } from "lucide-react";
import { mockDb } from "../../mock-db";
import { useAuthStore } from "../../stores/authStore";
import { getEmployeeName } from "../../stores/selectors/employeeSelectors";
import { indiaToday } from "../project-finance/projectFinanceModel";
import { canReview, requestBlock, stages } from "./salaryRequestModel.js";
import { useSalaryRequests } from "./useSalaryRequests";

const panel = "rounded-2xl border border-[var(--role-line)] bg-[var(--role-panel)] p-5 text-[var(--role-text)]";
const field = "block mt-1.5 w-full min-w-0 rounded-xl border border-[var(--role-line)] bg-[var(--role-surface)] px-3 py-2.5 text-sm";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--role-primary)] px-4 py-2 text-sm font-semibold text-[var(--role-on-primary)] hover:bg-[var(--role-primary-hover)] disabled:opacity-50";
const muted = "text-sm text-[var(--role-muted)]";
const name = id => getEmployeeName(mockDb.employees.byId[id]);
const monthLabel = month => new Date(month + "-01T12:00:00").toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const latestFirst = (a, b) => b.submittedAt.localeCompare(a.submittedAt);

function RequestHistory({ request }) {
  return <details className="mt-2 text-sm">
    <summary className="cursor-pointer font-medium">{stages[request.stage]} · View history</summary>
    <ol className="mt-2 space-y-2 border-l border-[var(--role-line)] pl-3">
      {request.history.map((event, i) => <li key={i} className={muted}>
        <strong>{name(event.employeeId)}</strong> {({ submit: "submitted", return: "returned", approve: "approved" })[event.type]} · {new Date(event.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })} IST
        {event.note && <p className="break-words">{event.note}</p>}
      </li>)}
    </ol>
  </details>;
}

export function EmployeeSalaryRequests({ user }) {
  const { requests, act, busy, error } = useSalaryRequests(user);
  const employee = mockDb.employees.byId[user.employeeId];
  const [today, setToday] = useState(indiaToday);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [projectId, setProjectId] = useState(employee.projectIds[0]);
  const [note, setNote] = useState("");
  useEffect(() => {
    const timer = setInterval(() => setToday(indiaToday()), 30000);
    return () => clearInterval(timer);
  }, []);
  const mine = Object.values(requests).filter(row => row.employeeId === employee.id).sort(latestFirst);
  const id = employee.id + ":" + month;
  const request = requests[id];
  const project = mockDb.projects.byId[request?.projectId || projectId];
  const blocked = requestBlock(user, project?.id, month, today);
  const pending = request && request.stage !== "returned";
  const changeMonth = value => { setMonth(value); setNote(""); };

  return <section className={panel} aria-label="Salary request">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold"><CalendarDays size={19} />Monthly salary request</h2>
        <p className={muted}>{project?.name} · Project Head {project && name(project.projectHeadEmployeeId)}</p>
      </div>
      <div className="flex min-w-0 flex-wrap gap-3">
        {employee.projectIds.length > 1 && <label className="min-w-0 text-sm">Project
          <select className={field} value={project?.id} disabled={!!request || busy} onChange={e => setProjectId(e.target.value)}>
            {employee.projectIds.map(key => <option key={key} value={key}>{mockDb.projects.byId[key]?.name}</option>)}
          </select>
        </label>}
        <label className="min-w-0 text-sm">Request month
          <input type="month" className={field} min={employee.joinedOn?.slice(0, 7)} max={today.slice(0, 7)}
            value={month} disabled={busy} onChange={e => changeMonth(e.target.value)} />
        </label>
      </div>
    </div>
    <div className="my-4 flex flex-wrap items-center gap-3 border-y border-[var(--role-line)] py-4 text-sm" role="status">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        {["Employee", "Project Head", "Super Admin"].map((label, index) => {
          const complete = [!!request, !!request?.headId, request?.stage === "approved"][index];
          const Icon = complete ? CheckCircle2 : Clock;
          return <span key={label} className="inline-flex items-center gap-2">
            {index > 0 && <span aria-hidden="true" className="mr-1 hidden sm:inline">→</span>}
            <Icon size={16} aria-hidden="true" className={complete ? "text-emerald-500" : "text-slate-400"} />{label}
          </span>;
        })}
      </div>
      <strong className="sm:ml-auto">{request ? stages[request.stage] : blocked || "Ready to submit"}</strong>
    </div>
    {request?.stage === "returned" && <p className="mb-3 break-words text-sm">Returned by {name(request.history.at(-1).employeeId)} · {request.history.at(-1).note}</p>}
    {!pending && <form className="flex flex-wrap items-end gap-3" onSubmit={async event => {
      event.preventDefault();
      if (!blocked && await act(id, { type: "submit", month, projectId: project.id, note })) setNote("");
    }}>
      {blocked ? <p className={muted}>{request ? blocked : "Choose a previous month for an outstanding request."}</p> :
        <label className="min-w-0 flex-1 basis-60 text-sm">Note to reviewer (optional)
          <input className={field} value={note} onChange={e => setNote(e.target.value)} maxLength={500} disabled={busy} />
        </label>}
      <button className={primary + " sm:ml-auto"} disabled={busy || !!blocked}><Send size={15} />
        {request ? "Resubmit salary request" : "Raise salary request"}
      </button>
    </form>}
    {error && <p role="alert" className="mt-3 text-sm">{error}</p>}
    {mine.length > 0 && <div className="mt-4 divide-y divide-[var(--role-line)]">
      {mine.map(row => <div key={row.month} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
        <button className="text-sm font-medium underline underline-offset-4" disabled={busy} onClick={() => changeMonth(row.month)}>{monthLabel(row.month)}</button>
        <RequestHistory request={row} />
      </div>)}
    </div>}
  </section>;
}

export function SalaryRequestQueue({ stage }) {
  const user = useAuthStore(state => state.currentUser) || mockDb.users.byId[stage === "project" ? "USR-0002" : "USR-0001"];
  const { requests, act, busy, error } = useSalaryRequests(user);
  const scoped = Object.values(requests).filter(row => canReview(row, user, stage)).sort(latestFirst);
  const pending = scoped.filter(row => row.stage === stage);
  const reviewed = scoped.filter(row => row.stage !== stage);
  const [history, setHistory] = useState(false);
  const rows = history ? reviewed : pending;

  return <section className={panel} aria-label="Employee salary requests">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold">Employee salary requests</h2>
        <p className={muted}>{stage === "project" ? "Approved requests go to Super Admin for final review." : "Final approval clears the request for payroll. Payment is recorded separately."}</p>
      </div>
      <div className="flex gap-1 rounded-xl bg-[var(--role-soft)] p-1">
        {[false, true].map(past => <button key={String(past)} aria-pressed={history === past}
          className="rounded-lg px-3 py-2 text-sm aria-pressed:bg-[var(--role-panel)] aria-pressed:font-semibold"
          onClick={() => setHistory(past)}>{past ? "Reviewed" : "Pending"} ({past ? reviewed.length : pending.length})</button>)}
      </div>
    </div>
    {error && <p role="alert" className="mt-3 text-sm">{error}</p>}
    {!rows.length && <p className={muted + " mt-4"} role="status">{history ? "No reviewed requests." : "No requests awaiting your approval."}</p>}
    {rows.map(row => {
      const id = row.employeeId + ":" + row.month;
      const submission = row.history.findLast(event => event.type === "submit");
      return <article key={id} className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--role-line)] pt-4">
        <div className="min-w-0 flex-1 basis-64">
          <h3 className="font-semibold">{name(row.employeeId)} · {monthLabel(row.month)}</h3>
          <p className={muted}>{row.employeeId} · {mockDb.employees.byId[row.employeeId].designation} · {mockDb.projects.byId[row.projectId].name}</p>
          {submission.note && <p className="mt-2 break-words text-sm">{submission.note}</p>}
          <RequestHistory request={row} />
        </div>
        {!history && <div className="flex flex-wrap items-start gap-3">
          <button className={primary} disabled={busy} onClick={() => act(id, { type: "approve", stage })}>
            {stage === "project" ? "Approve & forward" : "Approve request"}
          </button>
          <details className="min-w-0">
            <summary className="cursor-pointer px-2 py-3 text-sm font-medium">Return</summary>
            <form className="space-y-2" onSubmit={event => {
              event.preventDefault();
              act(id, { type: "return", stage, note: new FormData(event.currentTarget).get("reason") });
            }}>
              <label className="text-sm">Reason for return<textarea className={field} name="reason" required maxLength={500} /></label>
              <button disabled={busy} className={primary}>Return to employee</button>
            </form>
          </details>
        </div>}
      </article>;
    })}
  </section>;
}
