import { indiaToday } from "../project-finance/projectFinanceModel";
import { useGoalReports } from "./useGoalReports";
import { overviewRows, periodRange } from "./overview";

export function useOverview(role, fallbackUserId, period, project, selectedMonth) {
  const today = indiaToday();
  const range = periodRange(today, period, selectedMonth);
  const reports = useGoalReports(fallbackUserId, range.months.join(","), today);
  return { ...scopedOverview(role, project, range, reports), today };
}

function scopedOverview(role, project, range, reports) {
  const sample = reports[0]?.sample;
  // The placement page has a separate demo project list. Never attribute assigned work to a demo project.
  const assignedProjects = new Set(reports.flatMap(report => report.assigned.map(row => row.project)).filter(Boolean));
  const useAssignments = project && !sample && assignedProjects.size && !assignedProjects.has(project);
  const scope = useAssignments ? [...assignedProjects].join(", ") : project;
  const rows = overviewRows(role, range, reports, useAssignments ? undefined : project);
  return { range, reports, rows, scope, sample };
}

export function usePerformanceSummary(role, fallbackUserId, project) {
  const annual = useOverview(role, fallbackUserId, "Annual", project);
  const range = periodRange(indiaToday(), "Quarterly");
  const start = annual.range.months.indexOf(range.months[0]);
  const quarterly = scopedOverview(role, project, range, annual.reports.slice(start, start + 3));
  return { annual, quarterly };
}
