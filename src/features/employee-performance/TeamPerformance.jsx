import { useEffect, useMemo, useState } from "react";
import { getRoleScopes, mockDb } from "../../mock-db";
import { applyRoleScope } from "../../services/mockApiClient";
import { useAuthStore } from "../../stores/authStore";
import { readLeadWorkForEmployees } from "../../pages/ProjectLead/projectLeadMonitoringModel";
import { readPunches } from "../project-details/sessionPhotos";
import { indiaToday } from "../project-finance/projectFinanceModel";
import { useProjectExecutionStore } from "../project-finance/projectExecutionStore";
import { useEmployeeTargetStore } from "./employeeTargetStore";
import { badges, percentage, QuarterlyBonus, ScoreSummary } from "./PerformanceCards";
import { levels } from "./quarterlyScore";
import { teamPerformance } from "./teamPerformanceModel";
import "./teamPerformance.css";

function useTeamPerformance(employees, projects) {
  const user = useAuthStore(state => state.currentUser) || mockDb.users.byId["USR-0001"];
  const targets = useEmployeeTargetStore(state => state.targets);
  const invoices = useProjectExecutionStore(state => state.invoices);
  const today = indiaToday();
  const [punches, setPunches] = useState({});
  const scope = useMemo(() => {
    if (!getRoleScopes(user, mockDb).roleCodes.includes("SUPER_ADMIN")) return null;
    return {
      staff: applyRoleScope("employees", employees, user),
      projects: applyRoleScope("projects", projects, user),
    };
  }, [employees, projects, user]);

  useEffect(() => {
    if (!scope || mockDb.trainingSessions) return;
    const trainers = scope.staff.filter(employee => targets.some(row =>
      row.empId === employee.id && row.month?.startsWith(today.slice(0, 4)) &&
      [row.t1Label, row.t2Label].includes("Training Hours")));
    if (!trainers.length) return;
    let active = true;
    const batches = Object.values(mockDb.batches.byId).filter(batch => scope.projects.some(p => p.id === batch.projectId));
    Promise.all(trainers.map(async employee => {
      const assigned = batches.filter(batch => batch.trainerEmployeeId === employee.id || employee.assignedBatchIds?.includes(batch.id));
      const records = await Promise.all(assigned.map(batch => readPunches(employee.id, batch.id))).catch(() => []);
      return [employee.id, records.flat()];
    })).then(entries => { if (active) setPunches(Object.fromEntries(entries)); });
    return () => { active = false; };
  }, [scope, targets, today]);

  return useMemo(() => {
    if (!scope) return null;
    const leads = scope.staff.filter(employee => employee.designation === "Project Head");
    const work = readLeadWorkForEmployees(mockDb, leads, scope.projects);
    return teamPerformance(mockDb, scope.staff, scope.projects, {
      today, targets, invoices, punches, operations: work.records, operationsUnavailable: Boolean(work.errors.length),
    });
  }, [scope, targets, invoices, punches, today]);
}

export default function TeamPerformance({ employees, projects, projectId, onSelectProject }) {
  const data = useTeamPerformance(employees, projects);
  if (!data) return null;
  const team = projectId ? data.projects.find(item => item.id === projectId) : data.overall;
  if (!team) return null;
  return <section className="quarter-performance team-performance" aria-label="Employee performance">
    <header>
      <h2>Employee performance</h2>
      {team.sample && <span>Includes sample data</span>}
      <small aria-live="polite">{team.name ?? "All projects"} · {data.quarter}</small>
      {projectId && <button type="button" onClick={() => onSelectProject("all")}>All projects</button>}
    </header>
    {team.count ? <div className="quarter-body">
      <ScoreSummary team result={team} />
      <QuarterlyBonus team result={team} />
      <section>
        <h3>Annual tier distribution · {data.year}</h3>
        <strong className="quarter-number">{percentage(team.year)}</strong>
        <small> average achievement</small>
        <ul className="team-tiers">
          {levels.map(({ name }) => {
            const Icon = badges[name];
            return <li key={name}><Icon size={16} aria-hidden="true" />{name}<b>{team.tiers[name]}</b></li>;
          })}
        </ul>
        {team.ranked < team.count && <small>{team.count - team.ranked} pending</small>}
      </section>
    </div> : <p className="team-empty">No employees in the five performance roles for this project.</p>}
    {!projectId && data.projects.length > 0 && <details>
      <summary>Compare projects ({data.projects.length})</summary>
      <div className="team-table" tabIndex={0} role="region" aria-label="Project comparison">
        <table>
          <thead><tr>{["Project", "Employees", "Avg. score", "Quarterly targets", "Bonus eligible", "Avg. bonus", "Annual targets"].map(title => <th key={title} scope="col">{title}</th>)}</tr></thead>
          <tbody>{data.projects.map(item => <tr key={item.id}>
            <th scope="row"><button type="button" onClick={() => onSelectProject(item.id)}>{item.name}</button></th>
            <td>{item.count}</td><td>{percentage(item.score)}</td><td>{percentage(item.fulfillment)}</td>
            <td>{item.eligible} / {item.measured}</td><td>{percentage(item.bonus)}</td><td>{percentage(item.year)}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </details>}
    <details>
      <summary>How team performance is calculated</summary>
      <p>Each employee counts once across all projects. Project results use only that project’s assignments and attendance. Each average excludes employees missing that measurement.</p>
      <p>Individual scores combine 70% quarterly achievement and 30% attendance. Bonus eligibility starts at 80% quarterly achievement. The average includes zero bonuses and measures the share of planned bonus, not a payroll amount.</p>
      <p>Annual tiers use full-year targets. Silver starts at 0%, Gold at 75%, Platinum at 85% and Diamond at 95%.</p>
    </details>
  </section>;
}
