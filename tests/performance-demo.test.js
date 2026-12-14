import test from "node:test";
import assert from "node:assert/strict";
import { mockDb } from "../src/mock-db/index.js";
import { demoPerformanceProfile } from "../src/features/employee-performance/demoPerformance.js";
import { buildEmployeeMonthReport } from "../src/features/employee-performance/employeeReportModel.js";
import { buildLeaderboard } from "../src/features/leaderboard/leaderboardModel.js";

test("demo records populate the demo dashboard without overriding assigned targets or adding source records", () => {
  const employee = mockDb.employees.byId["EMP-0007"];
  const projectIds = ["PRJ-0001"];
  const today = "2026-12-11";
  const input = { db: mockDb, employees: [employee], projectIds, today, role: "PROJECT_HEAD" };
  const [sampleScore] = buildLeaderboard({ ...input, includeSamples: true });
  assert.equal(sampleScore.sample, true);
  assert.ok(sampleScore.cumulativeScore > 0);
  assert.equal(buildLeaderboard(input)[0].cumulativeScore, null);
  assert.equal(demoPerformanceProfile(mockDb, employee, projectIds, { today, targets: [{ empId: employee.id }] }), null);
  assert.equal(demoPerformanceProfile(mockDb, employee, ["PRJ-NEW"], { today }), null);
  const fixture = demoPerformanceProfile(mockDb, employee, projectIds, { today });
  const report = buildEmployeeMonthReport(fixture.db, fixture.employee, "2026-11", projectIds, fixture.options);
  assert.ok(report.attendance.length && report.targets.length && report.events.length && report.reviews.length);
  assert.ok(report.leaves.length && report.reimbursements.length && report.salaries.length);
  assert.ok(Object.keys(mockDb.attendance.byId).every((key) => !key.startsWith("sample-")));
});

test("the overall report totals monthly results and deduplicates leave applications and boundary weeks", async () => {
  const { overallEmployeeReport } = await import("../src/features/employee-performance/employeeReportModel.js");
  const employee = mockDb.employees.byId["EMP-0007"];
  const projectIds = ["PRJ-0001"];
  const fixture = demoPerformanceProfile(mockDb, employee, projectIds, { today: "2026-12-11" });
  const months = ["2026-11", "2026-12"].map((month) =>
    buildEmployeeMonthReport(fixture.db, fixture.employee, month, projectIds, fixture.options));
  const overall = overallEmployeeReport(months, 75);
  assert.equal(overall.completedWork, months[0].completedWork + months[1].completedWork);
  assert.equal(overall.targetRate, 75);
  assert.equal(overall.attendanceRate, overall.present / overall.recordedDays * 100);
  assert.ok(overall.weeks.length < months[0].weeks.length + months[1].weeks.length);
  assert.deepEqual([...new Set(overall.targets.map((target) => target.month))], ["2026-11", "2026-12"]);
});
