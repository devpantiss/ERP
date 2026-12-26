import { demoPerformanceProfile } from "./demoPerformance.js";
import { buildEmployeeMonthReport } from "./employeeReportModel.js";
import { completedTraining, performanceMonth } from "./goalProgress.js";
import { overviewRows, periodRange } from "./overview.js";
import { annualTier, levels, quarterlyScore, targetAchievement } from "./quarterlyScore.js";

export const performanceRoles = {
  MOBILIZER: "mobilizer", TRAINER: "trainer", PLACEMENT_OFFICER: "placement",
  CENTER_INCHARGE: "center", PROJECT_HEAD: "project",
};

function employeeResult(db, employee, role, ids, annual, quarter, options) {
  const sample = demoPerformanceProfile(db, employee, ids, options);
  const punches = options.punches?.[employee.id];
  const reports = annual.months.map(month => {
    const source = punches ? { ...db, trainingSessions: completedTraining(punches, employee.id, month) } : db;
    const report = buildEmployeeMonthReport(sample?.db ?? source, sample?.employee ?? employee,
      month, ids, sample?.options ?? options);
    return performanceMonth(report, Boolean(sample));
  });
  const { quarterly, yearly } = performancePeriods(role, reports, annual, quarter);
  return { ...quarterlyScore(quarterly), year: targetAchievement(yearly.rows), sample: Boolean(sample) };
}

export function performancePeriod(role, reports, range) {
  const sample = reports.some(report => report.sample);
  const project = sample && role === "placement" ? "Shaksham Sundargarh" : undefined;
  return { range, reports, sample, rows: overviewRows(role, range, reports, project) };
}

export function performancePeriods(role, reports, annual, quarter) {
  const start = annual.months.indexOf(quarter.months[0]);
  return {
    quarterly: performancePeriod(role, reports.slice(start, start + quarter.months.length), quarter),
    yearly: performancePeriod(role, reports, annual),
  };
}

export function summarizeTeam(results) {
  function average(key) {
    const measured = results.map(row => row[key]).filter(Number.isFinite);
    return measured.length ? measured.reduce((sum, value) => sum + value, 0) / measured.length : null;
  }
  const tiers = Object.fromEntries(levels.map(level => [level.name, 0]));
  for (const row of results) {
    const { level } = annualTier(row.year);
    if (level) tiers[level.name]++;
  }
  return {
    count: results.length, sample: results.some(row => row.sample),
    scored: results.filter(row => row.score != null).length,
    measured: results.filter(row => row.bonus != null).length,
    eligible: results.filter(row => row.bonus > 0).length,
    ranked: results.filter(row => row.year != null).length,
    score: average("score"), fulfillment: average("fulfillment"), attendance: average("attendance"),
    bonus: average("bonus"), year: average("year"), tiers,
  };
}

export function teamPerformance(db, employees, projects, options) {
  const annual = periodRange(options.today, "Annual");
  const quarter = periodRange(options.today, "Quarterly");
  const byProject = new Map(projects.map(project => [project.id, []]));
  const overall = [];
  for (const employee of new Map(employees.map(item => [item.id, item])).values()) {
    const role = employee.roleIds?.map(id => performanceRoles[db.roles.byId[id]?.code]).find(Boolean);
    const ids = [...new Set(employee.projectIds)].filter(id => byProject.has(id));
    if (!role || !ids.length) continue;
    const calculate = scope => employeeResult(db, employee, role, scope, annual, quarter, options);
    const result = calculate(ids);
    overall.push(result);
    for (const id of ids) byProject.get(id).push(ids.length === 1 ? result : calculate([id]));
  }
  return {
    quarter: quarter.label, year: annual.label, overall: summarizeTeam(overall),
    projects: projects.map(({ id, name }) => ({ id, name, ...summarizeTeam(byProject.get(id)) })),
  };
}
