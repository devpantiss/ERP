import test from "node:test";
import assert from "node:assert/strict";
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
