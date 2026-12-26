import { HeadingSymbol } from "../../components/common/PageHeading";
import { useState } from "react";
import { ArrowUpRight, ChevronDown, Search, Trophy } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { mockDb, getRoleScopes } from "../../mock-db";
import { useAuthStore } from "../../stores/authStore";
import { useEmployeeStore } from "../../stores/employeeStore";
import { applyRoleScope } from "../../services/mockApiClient";
import { readLeadWorkForEmployees } from "../../pages/ProjectLead/projectLeadMonitoringModel";
import { useEmployeeTargetStore } from "../employee-performance/employeeTargetStore";
import { recentMonths, monthLabel, validMonth } from "../employee-performance/employeeReportModel";
import EmployeeReportLink from "../employee-performance/EmployeeReportLink";
import { indiaToday } from "../project-finance/projectFinanceModel";
import { useProjectExecutionStore } from "../project-finance/projectExecutionStore";
import { buildLeaderboard, LEADERBOARD_ROLES } from "./leaderboardModel";
import "../../pages/ProjectLead/ProjectLead.css";
import "../../components/monitoring/monitoring.css";
import "./leaderboard.css";
import "./dashboardMonitoring.css";

const percent = (score) => score === null ? "Not scored" : `${score.toFixed(1)}%`;

const rankTones = ["amber", "sky", "violet"];

function DashboardRankings({ rows, centers, groupId, projectId, month, query }) {
  if (!rows.length) return <p className="lead-notice">{query ? "No employees match this search." : "No employees in this scope."}</p>;
  return (
    <ul className="ranking-list">
      {rows.map(row => {
        const locations = centers.filter(center => groupId === "all" ? row.centerIds.includes(center.id) : center.id === groupId);
        const initials = row.name.split(/\s+/).slice(0, 2).map(word => word[0]).join("");
        return (
          <li key={row.id}>
            <span className="crest-icon" data-tone={rankTones[row.rank - 1] || "default"} aria-hidden="true">
              {row.rank === null ? initials : '#' + row.rank}
            </span>
            <div className="ranking-person">
              <EmployeeReportLink employeeId={row.id} projectId={projectId} month={month}>{row.name}</EmployeeReportLink>
              <span>{row.role}</span>
            </div>
            <div className="ranking-score">
              <strong>{percent(row.score)}</strong>
              {row.score !== null && <progress value={row.score} max="100" aria-label={month ? "Month score" : "Cumulative score"} />}
            </div>
            <details>
              <summary>
                <span>{row.rank === null ? "Unranked" : "Rank " + row.rank} · {row.assignedTargets ? `${row.measuredTargets}/${row.assignedTargets} targets measured` : "No targets assigned"}</span>
                <ChevronDown size={14} aria-hidden="true" />
              </summary>
              <div className="ranking-breakdown">
                <p>{locations.map(center => center.name).join(", ") || "Unassigned"}</p>
                {month && <p>Cumulative score · {percent(row.cumulativeScore)}</p>}
                <p>Attendance · {row.attendance === null ? "Not recorded" : percent(row.attendance)} · {row.recordedDays} recorded {row.recordedDays === 1 ? "day" : "days"}</p>
                {row.reason && <p>{row.reason}</p>}
              </div>
            </details>
          </li>
        );
      })}
    </ul>
  );
}

export default function EmployeeLeaderboard({ level = "vertical", projectId, pageTitle, projectLeads = false }) {
  const session = useAuthStore((state) => state.currentUser);
  const records = useEmployeeStore((state) => state.records);
  const targets = useEmployeeTargetStore((state) => state.targets);
  const invoices = useProjectExecutionStore((state) => state.invoices);
  const catalog = useProjectExecutionStore((state) => state.catalog);
  void catalog;
  const user = session || mockDb.users.byId[level === "vertical" ? "USR-0001" : "USR-0002"];
  const [segment, setSegment] = useState("");
  const [queryParams, setQueryParams] = useSearchParams();
  const requestedMonth = queryParams.get("month");
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);
  const today = indiaToday();
  const month = validMonth(requestedMonth) && requestedMonth <= today.slice(0, 7) ? requestedMonth : "";
  const scope = getRoleScopes(user, mockDb);
  const authorized = !projectLeads || scope.roleCodes.includes("SUPER_ADMIN");
  const projects = authorized ? applyRoleScope("projects", Object.values(mockDb.projects.byId), user).filter((project) => !projectId || project.id === projectId) : [];
  const projectIds = projects.map((project) => project.id);
  const directory = new Map([...records, ...Object.values(mockDb.employees.byId)].map((record) => [record.id, record]));
  const employees = applyRoleScope("employees", [...directory.values()], user);
  const centers = applyRoleScope("centers", Object.values(mockDb.centers.byId), user).filter((center) => projectIds.includes(center.projectId));
  const leads = projectLeads ? employees.filter((employee) => employee.roleIds?.some((id) => mockDb.roles.byId[id]?.code === "PROJECT_HEAD")) : [];
  const work = projectLeads ? readLeadWorkForEmployees(mockDb, leads, projects) : { records: [], errors: [] };
  const role = projectLeads ? "PROJECT_HEAD" : level === "vertical" ? segment : "";
  const options = { db: mockDb, employees, projectIds, targets, invoices, today, month, role, includeSamples: Boolean(pageTitle), operations: work.records, operationsUnavailable: work.errors.length > 0 };
  const allRows = buildLeaderboard(options);
  const groups = level === "project" && segment === "centers"
    ? centers.map((center) => ({ id: center.id, label: center.name, rows: buildLeaderboard({ ...options, centerId: center.id }) }))
    : [{ id: "all", label: projectLeads ? "Project Leads" : LEADERBOARD_ROLES.find((item) => item.code === role)?.label || "Employees", rows: allRows }];
  const periods = [...new Set([...recentMonths(today.slice(0, 7), 13), ...(month ? [month] : []), ...targets.filter((target) => validMonth(target.month) && projectIds.includes(target.projectId) && target.month <= today.slice(0, 7)).map((target) => target.month)])].sort().reverse();
  const query = search.trim().toLowerCase();
  const Heading = pageTitle ? "h1" : "h2";
  const subject = projectLeads ? "Project Lead" : "employee";
  const columns = ["Rank", projectLeads ? "Project Lead" : "Employee", projectLeads ? "Projects" : "Role / Center", "Cumulative score", ...(month ? ["Month score"] : []), "Attendance", "Data coverage"];

  if (!authorized) return <section className="lead-workspace lead-empty"><h1>Project Lead performance unavailable</h1><p>This view is available to the Super Admin for their assigned vertical.</p></section>;

  return <section className={`lead-workspace employee-leaderboard${pageTitle ? " performance-directory" : ""}`} aria-labelledby={`leaderboard-${level}-heading`}>
    <header className={pageTitle ? "leaderboard-header" : "signal-heading"}>
      {pageTitle ? <HeadingSymbol /> : <span className="crest-icon" data-tone="amber"><Trophy size={23} aria-hidden="true" /></span>}
      <div>
        {pageTitle && <p className="lead-eyebrow">{level === "vertical" ? "Across your vertical" : projects[0]?.name || "Assigned project"}</p>}
        <Heading id={`leaderboard-${level}-heading`}>{pageTitle || "Employee Leaderboard"}</Heading>
        <p>{!pageTitle ? (level === "vertical" ? "Across your vertical" : projects[0]?.name || "Assigned project") : projectLeads ? "Compare Project Leads across their assigned projects." : "Compare target performance and open individual dashboards."}</p>
      </div>
      <div className="leaderboard-period">
        <label><span className={pageTitle ? undefined : "sr-only"}>Performance period</span>
          <select value={month} onChange={(event) => {
            const next = new URLSearchParams(queryParams);
            if (event.target.value) next.set("month", event.target.value);
            else next.delete("month");
            setQueryParams(next);
            setShowAll(false);
          }}>
            <option value="">Overall</option>
            {periods.map((period) => <option key={period} value={period}>{monthLabel(period)}</option>)}
          </select>
        </label>
        {projectLeads && <Link className="leaderboard-register" to="/super-admin/project-lead-work">Work register <ArrowUpRight size={15} aria-hidden="true" /></Link>}
      </div>
    </header>
      <div className={pageTitle ? "leaderboard-controls" : "ranking-controls"}>
        {!pageTitle && (
          <select aria-label="Leaderboard segment" value={segment} onChange={event => { setSegment(event.target.value); setShowAll(false); }}>
            <option value="">All roles</option>
            {level === "vertical" ? LEADERBOARD_ROLES.map(item => <option key={item.code} value={item.code}>{item.label}</option>)
              : <option value="centers">Center-wise</option>}
          </select>
        )}
        {pageTitle && !projectLeads && <div className="leaderboard-segments" role="group" aria-label="Leaderboard segment">
          <button aria-pressed={!segment} onClick={() => { setSegment(""); setShowAll(false); }}>All roles</button>
          {level === "vertical" ? LEADERBOARD_ROLES.map((item) => <button key={item.code} aria-pressed={segment === item.code} onClick={() => { setSegment(item.code); setShowAll(false); }}>{item.label}</button>)
            : <button aria-pressed={segment === "centers"} onClick={() => { setSegment("centers"); setShowAll(false); }}>Center-wise</button>}
        </div>}
        <label className="leaderboard-search"><Search size={16} aria-hidden="true" /><input type="search" aria-label={`Search ${subject}s`} placeholder={`Search ${subject}s…`} value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      </div>
    <div className="dashboard-panel-scroll" role="region" aria-label="Performance rankings" tabIndex={0} key={segment + month}>
      {!pageTitle && <div className="signal-caption"><strong>Employee</strong><span>{month ? "Month score" : "Cumulative score"}</span></div>}
      {!!work.errors.length && <p className="lead-error" role="alert">Some saved work records could not be read. Affected scores are unavailable.</p>}
      <div className="leaderboard-groups">{groups.map((group) => {
        const matching = group.rows.filter((row) => `${row.name} ${row.role} ${row.projectIds.map((id) => mockDb.projects.byId[id]?.name).join(" ")}`.toLowerCase().includes(query));
        const visible = projectLeads || showAll ? matching : matching.slice(0, 10);
        return <section key={group.id} aria-label={group.label}>
          {groups.length > 1 && <h3>{group.label}</h3>}
          {!pageTitle ? (
            <DashboardRankings rows={visible} centers={centers} groupId={group.id} projectId={projectId} month={month} query={query} />
          ) : <div className="monitoring-table performance-table" tabIndex={0} role="region" aria-label={`${group.label} scores`}>
            <table role="table">
              <caption className="sr-only">{group.label} performance</caption>
              <thead role="rowgroup"><tr role="row">{columns.map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead>
              <tbody role="rowgroup">{visible.length ? visible.map((row) => {
                const identity = projectLeads
                  ? row.projectIds.map((id) => mockDb.projects.byId[id]?.name).filter(Boolean).join(", ")
                  : <>{row.role}<small>{centers.filter((center) => group.id !== "all" ? center.id === group.id : row.centerIds.includes(center.id)).map((center) => center.name).join(", ") || "Unassigned"}</small></>;
                return <tr role="row" key={row.id}>
                  <td role="cell" data-label="Rank">{row.rank === null ? <span className="leaderboard-unranked">Unranked</span> : <span className="leaderboard-rank">#{row.rank}</span>}</td>
                  <th role="rowheader" scope="row" data-label={columns[1]}><EmployeeReportLink employeeId={row.id} projectId={projectId} month={month} overall={Boolean(pageTitle)} projectLead={projectLeads}>{row.name}</EmployeeReportLink>{row.sample && <small>Sample data</small>}</th>
                  <td role="cell" data-label={columns[2]}>{identity}</td>
                  <td role="cell" className="leaderboard-score" data-label="Cumulative score">{percent(row.cumulativeScore)}</td>
                  {month && <td role="cell" data-label="Month score">{percent(row.score)}</td>}
                  <td role="cell" data-label="Attendance">{row.attendance === null ? "Not recorded" : percent(row.attendance)}<small>{row.recordedDays} recorded {row.recordedDays === 1 ? "day" : "days"}</small></td>
                  <td role="cell" data-label="Data coverage">{row.measuredTargets}/{row.assignedTargets} targets measured<small>{row.reason}</small></td>
                </tr>;
              }) : <tr role="row" className="performance-empty-row"><td role="cell" colSpan={columns.length}>{query ? `No ${subject}s match this search.` : `No ${subject}s in this scope.`}</td></tr>}</tbody>
            </table>
          </div>}
          {matching.length > visible.length && <p className="lead-notice">Showing {visible.length} of {matching.length} employees.</p>}
        </section>;
      })}</div>
      {!projectLeads && groups.some((group) => group.rows.length > 10) && <button className="leaderboard-show-all" onClick={() => setShowAll((value) => !value)}>{showAll ? "Show top 10" : "Show all employees"}</button>}
      <details className="lead-notice"><summary>How scores are calculated</summary><p>Cumulative score averages completion across all assigned positive monthly targets, with each target capped at 100%. Every assigned target needs a measured result to receive a score. Rank follows the selected period. Sample rows rank separately. When scores tie, attendance breaks the tie only when everyone tied has at least three recorded working days.</p></details>
    </div>
  </section>;
}
