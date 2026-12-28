import test from "node:test";
import assert from "node:assert/strict";
import { monthlyGoals } from "../src/features/employee-performance/goalProgress.js";
import { mockDb } from "../src/mock-db/index.js";
import { overviewRows, periodRange } from "../src/features/employee-performance/overview.js";

const quarter = periodRange("2026-05-08", "Quarterly");
const demo = [{ sample: true, assigned: [] }];

test("calendar periods include the full plan and only elapsed achievements", () => {
  assert.deepEqual(quarter.months, ["2026-04", "2026-05", "2026-06"]);
  assert.equal(quarter.elapsed, 2);
  assert.equal(periodRange("2026-01-03", "Annual").elapsed, 1);
  assert.equal(periodRange("2026-12-08", "Monthly").label, "December 2026");
  const reports = [2, 3, 99].map(actual => ({ assigned: [{ label: "Enrolled", target: 5, actual }] }));
  const [row, missing] = overviewRows("mobilizer", quarter, reports);
  assert.equal(row.actual, 5);
  assert.equal(row.target, 15);
  assert.equal(missing.actual, null);
  assert.equal(missing.target, null);
});

test("attendance is weighted by recorded student days and excludes future months", () => {
  const reports = [80, 100, null].map((actual, i) => ({ assigned: [
    { label: "Center Attendance (%)", target: 95, actual, attendanceCount: i ? 30 : 10 },
  ] }));
  const attendance = overviewRows("center", quarter, reports)[1];
  assert.equal(attendance.actual, 95);
  assert.equal(attendance.target, 95);
});

test("role layouts, project filtering and bounded sample scores", () => {
  for (const [role, count] of Object.entries({ mobilizer: 4, trainer: 5, placement: 4, center: 6, project: 8 })) {
    const cards = overviewRows(role, quarter, demo);
    assert.equal(cards.length, count);
    for (const card of cards) {
      assert.ok(card.target > 0 && Number.isFinite(card.actual));
      if (card.rate) assert.ok(card.actual <= (card.stars ? 5 : 100));
    }
  }
  const placement = name => overviewRows("placement", quarter, demo, name)[0];
  assert.notEqual(placement("DMF Jajpur").actual, placement("DMF Keonjhar").actual);
  const assigned = [{ assigned: [{ label: "Placed Candidates", project: "A", actual: 8, target: 10 }] }];
  assert.equal(overviewRows("placement", quarter, assigned, "B")[0].actual, null);
});

test("selected periods count past months fully and leave future achievements blank", () => {
  const today = "2026-05-08";
  const past = periodRange(today, "Quarterly", "2026-01");
  assert.deepEqual(past.months, ["2026-01", "2026-02", "2026-03"]);
  assert.equal(past.elapsed, 3);
  assert.equal(periodRange(today, "Monthly", "2026-03").label, "March 2026");
  const future = periodRange(today, "Quarterly", "2026-07");
  assert.equal(future.elapsed, 0);
  const rows = overviewRows("mobilizer", future, demo);
  assert.equal(rows[0].target, 360);
  assert.ok(rows.every(row => row.actual === null));
});

test("project head center selection isolates targets and completed visits", () => {
  const employee = mockDb.employees.byId["EMP-0007"];
  const projectId = employee.projectIds[0];
  const centers = ["A", "B"].map(id => ({ id, projectId }));
  const db = { ...mockDb, centers: { byId: { A: centers[0], B: centers[1] } } };
  const targets = ["A", "B", null].map((centerId, i) => ({
    empId: employee.id, month: "2026-05", projectId, centerId, t1Label: "Client Visits Completed", t1: i + 2,
  }));
  const operations = ["A", "B", "B"].map((centerId, id) => ({
    id, projectId, centerId, employeeId: employee.id, kind: "visits", status: "COMPLETED", date: "2026-05-01",
  }));
  const report = center => monthlyGoals(db, employee, "2026-05", { today: "2026-05-08", targets, operations, center });
  assert.equal(report().assigned.length, 3);
  assert.deepEqual(report(centers[0]).assigned.map(row => [row.actual, row.target]), [[1, 2]]);
  assert.deepEqual(report(centers[1]).assigned.map(row => [row.actual, row.target]), [[2, 3]]);
});

test("illustrative project volumes reconcile across centers for each period", () => {
  for (const period of ["Monthly", "Quarterly", "Annual"]) {
    const range = periodRange("2026-05-08", period);
    const overall = overviewRows("project", range, demo);
    const centers = Array.from({ length: 5 }, (_, index) =>
      overviewRows("project", range, demo, undefined, { index, count: 5 }));
    overall.forEach((metric, i) => {
      if (metric.rate) return;
      for (const key of ["actual", "target"]) {
        assert.equal(centers.reduce((sum, rows) => sum + rows[i][key], 0), metric[key]);
      }
    });
  }
});
