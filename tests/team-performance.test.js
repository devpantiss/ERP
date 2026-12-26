import test from "node:test";
import assert from "node:assert/strict";
import { mockDb } from "../src/mock-db/index.js";
import { monthlyGoals, performanceMonth } from "../src/features/employee-performance/goalProgress.js";
import { demoPerformanceProfile } from "../src/features/employee-performance/demoPerformance.js";
import { buildEmployeeMonthReport } from "../src/features/employee-performance/employeeReportModel.js";
import { periodRange, overviewRows } from "../src/features/employee-performance/overview.js";
import { quarterlyScore, targetAchievement } from "../src/features/employee-performance/quarterlyScore.js";
import { performancePeriods, summarizeTeam, teamPerformance } from "../src/features/employee-performance/teamPerformanceModel.js";

test("team averages exclude pending scores and include zero bonuses", () => {
  const team = summarizeTeam([
    { score: 75, fulfillment: 70, attendance: 90, bonus: 0, year: 74 },
    { score: 95, fulfillment: 90, attendance: 100, bonus: 90, year: 95 },
    { score: null, bonus: null, year: null },
  ]);
  assert.equal(team.score, 85);
  assert.equal(team.fulfillment, 80);
  assert.equal(team.bonus, 45);
  assert.equal(team.eligible, 1);
  assert.equal(team.measured, 2);
  assert.equal(team.count, 3);
  assert.deepEqual(team.tiers, { Silver: 1, Gold: 0, Platinum: 0, Diamond: 1 });
  assert.equal(summarizeTeam([]).score, null);
});

test("shared employees count once overall and only scoped work and attendance count per project", () => {
  const employee = { ...mockDb.employees.byId["EMP-0003"], projectIds: ["A", "B"] };
  const projects = ["A", "B", "C"].map(id => ({ id, name: id }));
  const targets = ["A", "B"].map(projectId => ({
    empId: employee.id, month: "2026-12", projectId, t1Label: "Community Drives", t1: 1,
  }));
  const mark = { subjectType: "EMPLOYEE", subjectId: employee.id };
  const db = {
    ...mockDb,
    attendance: { byId: {
      a: { ...mark, projectId: "A", date: "2026-12-01", status: "PRESENT" },
      b: { ...mark, projectId: "B", date: "2026-12-02", status: "ABSENT" },
    } },
    tourRequests: { byId: { a: {
      employeeId: employee.id, projectId: "A", purpose: "Community", fromDate: "2026-12-01", status: "COMPLETED",
    } } },
  };
  const data = teamPerformance(db, [employee, employee], projects, { today: "2026-12-26", targets });
  assert.equal(data.overall.count, 1);
  assert.equal(data.overall.score, 50);
  assert.equal(data.projects[0].score, 100);
  assert.equal(data.projects[1].score, 0);
  assert.equal(data.projects[2].count, 0);
  assert.equal(data.projects[2].year, null);
});

test("individual performance matches dashboard metrics and team scoring for each role", () => {
  const today = "2026-05-18";
  const options = { today, targets: [] };
  const annual = periodRange(today, "Annual");
  const quarter = periodRange(today, "Quarterly");
  for (const [id, role] of Object.entries({
    "EMP-0001": "trainer", "EMP-0002": "placement", "EMP-0003": "mobilizer",
    "EMP-0007": "project", "EMP-0011": "center",
  })) {
    const employee = mockDb.employees.byId[id];
    const ids = employee.projectIds;
    const sample = demoPerformanceProfile(mockDb, employee, ids, options);
    const read = month => performanceMonth(buildEmployeeMonthReport(sample.db, sample.employee, month, ids, sample.options), true);
    const { quarterly, yearly } = performancePeriods(role, annual.months.map(read), annual, quarter);
    for (const { range, rows } of [quarterly, yearly]) {
      const dashboard = range.months.map(month => monthlyGoals(mockDb, employee, month, options, sample));
      assert.deepEqual(rows, overviewRows(role, range, dashboard, role === "placement" ? "Shaksham Sundargarh" : undefined));
    }
    const team = teamPerformance(mockDb, [employee], ids.map(id => mockDb.projects.byId[id]), options).overall;
    assert.equal(quarterlyScore(quarterly).score, team.score);
    assert.equal(quarterlyScore(quarterly).bonus, team.bonus);
    assert.equal(targetAchievement(yearly.rows), team.year);
  }
});
