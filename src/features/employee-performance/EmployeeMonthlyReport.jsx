import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { Activity, ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, ClipboardCheck, RefreshCw, Target, Trophy } from "lucide-react";
import { mockDb, getRoleScopes } from "../../mock-db";
import { useAuthStore } from "../../stores/authStore";
import { useEmployeeStore } from "../../stores/employeeStore";
import { applyRoleScope } from "../../services/mockApiClient";
import { useProjectExecutionStore } from "../project-finance/projectExecutionStore";
import { indiaToday, money } from "../project-finance/projectFinanceModel";
import { readLeadWorkForEmployees } from "../../pages/ProjectLead/projectLeadMonitoringModel";
import { demoPerformanceProfile } from "./demoPerformance";
import { employeeTargetScore } from "../leaderboard/leaderboardModel";
import { useEmployeeTargetStore } from "./employeeTargetStore";
import { buildEmployeeMonthReport, employeeDataMonths, monthLabel, overallEmployeeReport, PROJECT_LEAD_METRICS, recentMonths, shiftMonth, validMonth } from "./employeeReportModel";
import "../../pages/ProjectLead/ProjectLead.css";
import "../../components/monitoring/monitoring.css";
import { PerformanceOverviewView } from "./PerformanceOverview";
import { PerformanceSummary } from "./QuarterlyPerformance";
import { performancePeriod, performancePeriods, performanceRoles } from "./teamPerformanceModel";
import { periodRange } from "./overview";
import { targetAchievement } from "./quarterlyScore";
import { completedTraining, performanceMonth } from "./goalProgress";
import { readPunches } from "../project-details/sessionPhotos";
import "./employeePerformance.css";

const displayStatus = (status) => status?.replaceAll("_", " ").toLowerCase() || "Not recorded";
const rate = (value) => value === null ? "Not recorded" : `${value.toFixed(1)}%`;
const TABS = [["overview", "Performance"], ["attendance", "Attendance"], ["work", "Work log"], ["hr", "HR records"]];
const METRICS = {
  PROJECT_HEAD: PROJECT_LEAD_METRICS,
  CENTER_INCHARGE: ["Center Attendance (%)", "Completed Batches"],
  TRAINER: ["Training Hours", "Exposure Visits"],
  MOBILIZER: ["Enrolled", "Community Drives"],
  PLACEMENT_OFFICER: ["Placed Candidates", "Placement Drives Conducted"],
};

function ReportTable({ title, headers, items, renderRow, empty }) {
  const pageSize = 5;
  const [requestedOffset, setRequestedOffset] = useState(0);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(Math.floor(requestedOffset / pageSize) + 1, totalPages);
  const offset = (page - 1) * pageSize;
  const pageItems = items.slice(offset, offset + pageSize);

  function setPage(number) {
    setRequestedOffset((number - 1) * pageSize);
  }

  if (!items.length) return <p className="employee-empty employee-table-empty">{empty || "No records in this period."}</p>;

  function move(step) {
    const next = page + step;
    if (next >= 1 && next <= totalPages) setPage(next);
  }

  return <>
    <div className="monitoring-table performance-table" tabIndex={0} role="region" aria-label={title}>
      <table role="table">
        <caption className="sr-only">{title}</caption>
        <thead role="rowgroup"><tr role="row">{headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr></thead>
        <tbody role="rowgroup">{pageItems.map((item, index) => <tr role="row" key={item.id || offset + index}>
          {renderRow(item).map((value, cell) => <td role="cell" key={headers[cell]} data-label={headers[cell]}><div>{value ?? "—"}</div></td>)}
        </tr>)}</tbody>
      </table>
    </div>
    <div className="employee-table-footer">
      <p role="status" aria-atomic="true">
        {totalPages > 1 ? `${offset + 1}–${offset + pageItems.length} of ${items.length} records` : `${items.length} ${items.length === 1 ? "record" : "records"}`}
      </p>
      {totalPages > 1 && <nav aria-label={`${title} pages`} className="employee-table-pagination">
        <button type="button" aria-label={`Previous page of ${title}`} aria-disabled={page === 1} onClick={() => move(-1)}><ChevronLeft size={17} aria-hidden="true" /></button>
        <select aria-label={`Page of ${title}`} value={page} onChange={(event) => setPage(Number(event.target.value))}>
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) =>
            <option key={number} value={number}>{number} of {totalPages}</option>
          )}
        </select>
        <button type="button" aria-label={`Next page of ${title}`} aria-disabled={page === totalPages} onClick={() => move(1)}><ChevronRight size={17} aria-hidden="true" /></button>
      </nav>}
    </div>
  </>;
}

function ReportRecords({ label, sections, scopeKey }) {
  const [active, setActive] = useState(sections[0].id);
  const section = sections.find(({ id }) => id === active) || sections[0];
  return <div className="employee-report-sections">
    <section aria-label={label}>
      {sections.length > 1 && <div className="employee-record-views" role="group" aria-label={`${label} views`}>
        {sections.map(({ id, tab, items }) => <button key={id} type="button" aria-pressed={id === section.id} onClick={() => setActive(id)}>
          {tab}<span>{items.length}</span>
        </button>)}
      </div>}
      <header className="employee-record-heading">
        <h2>{section.title}</h2>
        {section.note && <p className="employee-section-note">{section.note}</p>}
      </header>
      {section.summary}
      <ReportTable key={`${scopeKey}:${section.id}`} {...section} />
    </section>
  </div>;
}

function ReportOverview({ report, metricLabels, history, projectIds, setMonth, scopeKey }) {
  const overall = !report.month;
  return <ReportRecords label="Performance" scopeKey={scopeKey} sections={[
    {
      id: "targets", tab: "Targets", title: overall ? "Targets by month" : "Monthly targets & outcomes",
      headers: [...(overall ? ["Month"] : []), "Target", "Assigned", "Achieved", "Completion"],
      items: report.targets,
      empty: "No targets have been assigned.",
      summary: metricLabels.length > 0 && <dl className="employee-role-metrics">{metricLabels.map((label) =>
        <div key={label}><dt>{label}</dt><dd>{label.endsWith("(%)") ? rate(report.metrics[label]) : report.metrics[label] ?? "Not recorded"}</dd></div>
      )}</dl>,
      renderRow: (target) => [
        ...(overall ? [monthLabel(target.month)] : []),
        <>{target.label}{projectIds.length > 1 && <small>{mockDb.projects.byId[target.projectId]?.name || "Employee-wide"}</small>}</>,
        target.target, target.actual ?? "Not recorded", target.target > 0 ? rate(target.achievement) : "Not assigned",
      ],
    },
    {
      id: "history", tab: "Monthly history", title: "Month-wise performance",
      headers: ["Month", "Attendance", "Completed work", "Target completion", "Status"],
      items: history,
      renderRow: (month) => [
        <button type="button" aria-current={month.month === report.month ? "date" : undefined} onClick={() => setMonth(month.month)}>{monthLabel(month.month)}</button>,
        rate(month.attendanceRate), month.completedWork, rate(month.targetRate), month.status,
      ],
    },
    {
      id: "reviews", tab: "Reviews", title: "Performance reviews",
      headers: ["Review date", "Score", "Notes"],
      items: report.reviews,
      empty: "No performance reviews in this period.",
      renderRow: (review) => [
        review.date, typeof review.score === "number" ? `${review.score}/100` : "No numeric score",
        review.notes ? <details className="employee-review"><summary aria-label={`Read notes for the ${review.date} review`}>Read notes</summary><p>{review.notes}</p></details> : "No review notes recorded.",
      ],
    },
  ]} />;
}

function ReportAttendance({ report, scopeKey }) {
  return <ReportRecords label="Attendance" scopeKey={scopeKey} sections={[
    {
      id: "daily", tab: "Daily", title: "Daily attendance",
      note: `${report.present} present (including ${report.late} late) · ${report.absent} absent · ${report.recordedDays} marked working days`,
      headers: ["Date", "Status", "Punch in", "Punch out", "Project"],
      items: report.attendance,
      renderRow: (record) => [record.date, displayStatus(record.status), record.punchIn?.time || "—", record.punchOut?.time || "—", mockDb.projects.byId[record.projectId]?.name],
    },
    {
      id: "weekly", tab: "Weekly", title: "Weekly attendance",
      note: "Completed Monday–Sunday weeks below 70% are flagged using recorded working days.",
      headers: ["From", "To", "Recorded days", "Attendance", "Status"],
      items: report.weeks,
      renderRow: (week) => [week.start, week.end, week.days, rate(week.rate), week.warning ? "Warning · below 70%" : week.rate === null ? "No records" : week.complete ? "Recorded" : "In progress"],
    },
  ]} />;
}

function ReportWork({ report, scopeKey }) {
  return <ReportRecords label="Work log" scopeKey={scopeKey} sections={[{
    id: "work", title: "Work log", headers: ["Date", "Activity", "Project / Center", "Status"],
    items: report.events,
    empty: "No dated work records attributed to this person in this period.",
    renderRow: (event) => [
      event.date.slice(0, 10), event.title,
      <>{mockDb.projects.byId[event.projectId]?.name}<small>{mockDb.centers.byId[event.centerId]?.name || "Project-wide"}</small></>,
      displayStatus(event.status),
    ],
  }]} />;
}

function ReportHR({ report, scopeKey }) {
  return <ReportRecords label="HR records" scopeKey={scopeKey} sections={[
    {
      id: "leave", tab: "Leave", title: "Leave requests",
      headers: ["From", "To", "Reason", "Status"],
      items: report.leaves,
      renderRow: (leave) => [leave.fromDate, leave.toDate, leave.reason, displayStatus(leave.status)],
    },
    {
      id: "salary", tab: "Salary", title: "Salary records",
      headers: ["Month", "Gross salary", "Payroll attendance days", "Status"],
      items: report.salaries,
      renderRow: (salary) => [monthLabel(salary.month), money(salary.grossAmount), salary.attendanceDays, displayStatus(salary.status)],
    },
    {
      id: "reimbursement", tab: "Reimbursements", title: "Reimbursements",
      headers: ["Submitted", "Claim", "Amount", "Status"],
      items: report.reimbursements,
      renderRow: (claim) => [(claim.submittedOn || claim.createdAt)?.slice(0, 10), claim.claimTitle, money(claim.totalAmount ?? claim.amount), displayStatus(claim.status)],
    },
  ]} />;
}

export default function EmployeeMonthlyReport({ projectLead = false }) {
  const { employeeId } = useParams();
  const location = useLocation();
  const [query, setQuery] = useSearchParams();
  const vertical = location.pathname.startsWith("/super-admin");
  const session = useAuthStore((state) => state.currentUser);
  const employeeRecords = useEmployeeStore((state) => state.records);
  const user = session || mockDb.users.byId[vertical ? "USR-0001" : "USR-0002"];
  const targets = useEmployeeTargetStore((state) => state.targets);
  const invoices = useProjectExecutionStore((state) => state.invoices);
  const heading = useRef(null);
  const [tab, setTab] = useState("overview");
  const [revision, refresh] = useState(0);

  useEffect(() => {
    heading.current?.focus();
  }, [employeeId]);

  const raw = mockDb.employees.byId[employeeId] || employeeRecords.find((employee) => employee.id === employeeId);
  const roleCodes = (raw?.roleIds || []).map((id) => mockDb.roles.byId[id]?.code);
  const viewerRoles = getRoleScopes(user, mockDb).roleCodes;
  const access = projectLead ? viewerRoles.includes("SUPER_ADMIN") && roleCodes.includes("PROJECT_HEAD")
    : viewerRoles.some((role) => ["SUPER_ADMIN", "PROJECT_HEAD"].includes(role));
  const employee = access && raw && applyRoleScope("employees", [raw], user)[0];
  const allowedProjects = applyRoleScope("projects", Object.values(mockDb.projects.byId), user).filter((project) => employee?.projectIds?.includes(project.id));
  const selectedProjectId = query.get("projectId") || "";
  const projects = allowedProjects.filter((project) => !selectedProjectId || project.id === selectedProjectId);
  const projectIds = projects.map((project) => project.id);
  const today = indiaToday();
  const currentMonth = today.slice(0, 7);
  const isLead = employee && roleCodes.includes("PROJECT_HEAD");
  const work = isLead ? readLeadWorkForEmployees(mockDb, [employee], projects) : { records: [], errors: [] };
  const sampleProfile = employee && demoPerformanceProfile(mockDb, employee, projectIds, { targets, today });
  const sample = query.get("data") === "recorded" ? null : sampleProfile;
  const role = vertical && roleCodes.map(code => performanceRoles[code]).find(Boolean);
  const [training, setTraining] = useState(null);
  const batchIds = role === "trainer" && employee && !sample && !mockDb.trainingSessions
    ? Object.values(mockDb.batches.byId).filter(batch => projectIds.includes(batch.projectId) &&
      (batch.trainerEmployeeId === employee.id || employee.assignedBatchIds?.includes(batch.id))).map(batch => batch.id).join(",") : "";
  useEffect(() => {
    if (!batchIds) return;
    let active = true;
    Promise.all(batchIds.split(",").map(id => readPunches(employeeId, id)))
      .then(records => { if (active) setTraining({ employeeId, batchIds, records: records.flat() }); })
      .catch(() => { if (active) setTraining(null); });
    return () => { active = false; };
  }, [employeeId, batchIds, revision]);
  const punches = training && training.employeeId === employeeId && training.batchIds === batchIds ? training.records : null;
  const reportDb = sample ? sample.db : mockDb;
  const reportEmployee = sample ? sample.employee : employee;
  const options = sample ? sample.options : { targets, invoices, operations: work.records, operationsUnavailable: work.errors.length > 0, today };
  const monthsWithData = employee ? employeeDataMonths(reportDb, reportEmployee, projectIds, options).filter((month) => month <= currentMonth) : [];
  const requestedMonth = query.get("month");
  const defaultMonth = role ? currentMonth : sample ? shiftMonth(currentMonth, -1) : monthsWithData[0] || currentMonth;
  const lastMonth = role ? today.slice(0, 4) + "-12" : currentMonth;
  const selectedMonth = validMonth(requestedMonth) && requestedMonth <= lastMonth ? requestedMonth : defaultMonth;
  const period = role && ["Quarterly", "Annual"].includes(query.get("period")) ? query.get("period") : "Monthly";
  const quarter = query.get("quarter");
  const anchor = period === "Monthly" ? selectedMonth : period === "Quarterly" && validMonth(quarter)
    && quarter.slice(0, 4) === today.slice(0, 4) ? quarter : currentMonth;
  const range = periodRange(today, period, anchor);
  const isOverall = !role && query.get("period") === "overall";

  function setPeriod(value, start) {
    const next = new URLSearchParams(query);
    if (value === "Monthly" || value === "monthly") next.delete("period");
    else next.set("period", value);
    if (start) next.set(value === "Quarterly" ? "quarter" : "month", start);
    setQuery(next, { state: location.state });
  }

  function setDataSource(source) {
    setQuery((previous) => {
      const next = new URLSearchParams(previous);
      if (source === "recorded") next.set("data", "recorded");
      else next.delete("data");
      return next;
    }, { state: location.state });
  }

  function setMonth(month) {
    if (validMonth(month) && month <= lastMonth) setPeriod("Monthly", month);
  }
  function setProject(id) {
    setQuery((previous) => {
      const next = new URLSearchParams(previous);
      if (id) next.set("projectId", id);
      else next.delete("projectId");
      return next;
    }, { state: location.state });
  }

  const from = location.state?.from;
  const base = vertical ? "/super-admin" : "/project-head";
  const back = typeof from === "string" && (from.startsWith(`${base}/`) || (!vertical && from.startsWith("/admin/")))
    ? from : projectLead ? "/super-admin/project-lead-monitoring" : vertical ? "/super-admin/employee-performance" : "/admin/employee-list";
  const backText = projectLead ? "Back to Project Leads" : "Back to employees";
  if (!employee || !projectIds.length) return <section className="lead-workspace">
    <Link to={back} className="employee-back"><ArrowLeft size={16} aria-hidden="true" />{backText}</Link>
    <div className="lead-empty"><h1 ref={heading} tabIndex={-1}>Performance dashboard unavailable</h1><p>The person or selected project is outside your assigned scope, or the record is unavailable.</p></div>
  </section>;

  const cumulative = employeeTargetScore(reportDb, reportEmployee, projectIds, options);
  const name = [employee.firstName, employee.lastName].filter(Boolean).join(" ");
  const cache = new Map();
  function readMonth(month) {
    if (!cache.has(month)) {
      const db = punches ? { ...reportDb, trainingSessions: completedTraining(punches, employeeId, month) } : reportDb;
      cache.set(month, buildEmployeeMonthReport(db, reportEmployee, month, projectIds, options));
    }
    return cache.get(month);
  }
  const monthsFor = interval => interval.months.map(month => performanceMonth(readMonth(month), Boolean(sample)));
  const annual = periodRange(today, "Annual");
  const summary = role && performancePeriods(role, monthsFor(annual), annual, periodRange(today, "Quarterly"));
  const overview = role && performancePeriod(role, monthsFor(range), range);
  const historyMonths = role && period !== "Monthly" ? range.months.slice(0, range.elapsed).reverse()
    : isOverall && monthsWithData.length ? monthsWithData : recentMonths(selectedMonth);
  const history = historyMonths.filter(month => !employee.joinedOn || month >= employee.joinedOn.slice(0, 7)).map(readMonth);
  const report = isOverall ? overallEmployeeReport(history, cumulative.score)
    : period === "Monthly" ? readMonth(selectedMonth)
    : overallEmployeeReport(range.months.map(readMonth).reverse(), targetAchievement(overview.rows));
  const scopeKey = JSON.stringify([employeeId, selectedProjectId, isOverall ? "overall" : range.label, Boolean(sample)]);
  const achievement = role ? targetAchievement(overview.rows) : report.targetRate;
  const activeTargets = report.targets.filter((target) => target.target > 0);
  const metricLabels = role || isOverall ? [] : roleCodes.map((code) => METRICS[code]).find(Boolean) || [];
  const manager = mockDb.employees.byId[employee.managerEmployeeId];
  const centerNames = (employee.centerIds || []).map((id) => mockDb.centers.byId[id]).filter((center) => center && projectIds.includes(center.projectId)).map((center) => center.name);
  const kpis = [
    [role ? "All-time target score" : "Cumulative score", cumulative.score === null ? "Not scored" : rate(cumulative.score), `All months · ${cumulative.measuredTargets}/${cumulative.assignedTargets} targets measured`, Trophy],
    ["Attendance", rate(report.attendanceRate), `${report.present} present / ${report.recordedDays} recorded days`, Activity],
    ["Completed work", report.completedWork, `${report.events.length} dated work records`, ClipboardCheck],
    [role ? "Target achievement" : "Target completion", rate(achievement), role ? range.label : activeTargets.length ? `${activeTargets.filter((target) => target.achievement !== null && target.achievement >= 100).length} of ${activeTargets.length} targets achieved` : "No targets assigned", Target],
    ["Approved leave", report.leaveDays, !report.month ? "Calendar days across the period" : "Calendar days in this month", CalendarDays],
  ];

  function navigateTab(event, index) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? TABS.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length;
    setTab(TABS[next][0]);
    document.getElementById(`employee-tab-${TABS[next][0]}`)?.focus();
  }

  return <section className="lead-workspace employee-month-report">
    <Link to={back} className="employee-back"><ArrowLeft size={16} aria-hidden="true" />{backText}</Link>
    <header className="employee-report-header profile-hero">
      <div className="employee-person">
        <span className="employee-avatar crest-icon" aria-hidden="true">{[employee.firstName, employee.lastName].filter(Boolean).map((part) => part[0]).join("")}</span>
        <div><p className="lead-eyebrow">{isLead ? "Project Lead Performance" : "Employee Performance"}</p>
          <h1 ref={heading} tabIndex={-1}>{name}</h1>
          <p>{employee.designation} · {employee.employeeCode || employee.id}</p>
        </div>
      </div>
      <span className={`lead-status ${report.warnings.length && !sample ? "monitoring-warning" : ""}`}>{sample ? "Sample data" : report.status}</span>
    </header>
    <dl className="employee-identity">
      <div><dt>Projects</dt><dd>{projects.map((project) => project.name).join(", ")}</dd></div>
      <div><dt>Centers</dt><dd>{centerNames.join(", ") || "Unassigned"}</dd></div>
      <div><dt>Reporting head</dt><dd>{manager ? `${manager.firstName} ${manager.lastName}` : "Unassigned"}</dd></div>
      <div><dt>Contact</dt><dd>{employee.email || "Not provided"}{employee.phone && <small>{employee.phone}</small>}</dd></div>
    </dl>
    <div className="lead-toolbar employee-month-toolbar">
      {!role && <label>Performance period<select value={isOverall ? "overall" : "monthly"} onChange={(event) => setPeriod(event.target.value)}>
        <option value="overall">Overall</option><option value="monthly">Monthly</option>
      </select></label>}
      {sampleProfile && <label>Data source<select value={sample ? "sample" : "recorded"} onChange={(event) => setDataSource(event.target.value)}>
        <option value="sample">Sample data</option><option value="recorded">Recorded data</option>
      </select></label>}
      {!role && !isOverall && <div className="employee-month-picker">
        <button type="button" onClick={() => setMonth(shiftMonth(selectedMonth, -1))} disabled={!!employee.joinedOn && shiftMonth(selectedMonth, -1) < employee.joinedOn.slice(0, 7)} aria-label="Previous month"><ChevronLeft size={16} aria-hidden="true" /></button>
        <label>Report month<input type="month" value={selectedMonth} max={currentMonth} min={employee.joinedOn?.slice(0, 7)} onChange={(event) => setMonth(event.target.value)} /></label>
        <button type="button" onClick={() => setMonth(shiftMonth(selectedMonth, 1))} disabled={selectedMonth >= currentMonth} aria-label="Next month"><ChevronRight size={16} aria-hidden="true" /></button>
      </div>}
      {allowedProjects.length > 1 && <label>Project<select value={selectedProjectId} onChange={(event) => setProject(event.target.value)}><option value="">All assigned projects</option>{allowedProjects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>}
      <button type="button" onClick={() => refresh((value) => value + 1)}><RefreshCw size={15} aria-hidden="true" />Refresh</button>
    </div>
    {sample && <p className="employee-section-note">Illustrative scores and records for this demo profile.</p>}
    {!sample && work.errors.length > 0 && <p className="lead-error" role="alert">Some saved work records could not be read. Affected scores are unavailable.</p>}
    {role && <div className="workspace-dashboard employee-dashboard">
      <PerformanceOverviewView {...overview} historyMonths={monthsWithData} role={role} today={today} period={period} setPeriod={setPeriod}
        onSelect={month => setPeriod(period, month)} />
      <PerformanceSummary title="Performance summary" quarterly={summary.quarterly} annual={summary.yearly} />
    </div>}
    <section className="employee-score-section" aria-label="Report metrics">
      <h2>{isOverall ? "Overall performance" : range.label}</h2>
      <dl className="employee-kpis">{kpis.map(([label, value, detail, Icon]) =>
        <div key={label}><dt><Icon size={16} aria-hidden="true" />{label}</dt><dd>{value}<small>{detail}</small></dd></div>
      )}</dl>
    </section>
    {!sample && report.warnings.length > 0 && <div className="employee-warning" role="status"><strong>Needs attention</strong><ul>{report.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul></div>}
    <div className="employee-tabs" role="tablist" aria-label="Performance report sections">
      {TABS.map(([id, label], index) => <button type="button" id={`employee-tab-${id}`} key={id} role="tab" aria-selected={tab === id} aria-controls={`employee-panel-${id}`} tabIndex={tab === id ? 0 : -1} onKeyDown={(event) => navigateTab(event, index)} onClick={() => setTab(id)}>{label}</button>)}
    </div>
    {TABS.map(([id]) => <div key={id} role="tabpanel" id={`employee-panel-${id}`} aria-labelledby={`employee-tab-${id}`} hidden={tab !== id} tabIndex={0}>
      {tab === id && <>
        {id === "overview" && <ReportOverview {...{report, metricLabels, history, projectIds, setMonth, scopeKey}} />}
        {id === "attendance" && <ReportAttendance report={report} scopeKey={scopeKey} />}
        {id === "work" && <ReportWork report={report} scopeKey={scopeKey} />}
        {id === "hr" && <ReportHR report={report} scopeKey={scopeKey} />}
      </>}
    </div>)}
  </section>;
}
