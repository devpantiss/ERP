import test from "node:test";
import assert from "node:assert/strict";
import { mockDb } from "../src/mock-db/index.js";
import { completedTraining, monthlyGoals, nextStep, percent } from "../src/features/employee-performance/goalProgress.js";

const employee = mockDb.employees.byId["EMP-0001"];
const month = "2026-12";
const today = month + "-21";
const assigned = {
  empId: employee.id, projectId: employee.projectIds[0], month,
  t1Label: "Training Hours", t1: 4, t2Label: "Exposure Visits", t2: 0,
};
const punch = {
  date: today, projectId: assigned.projectId, employeeId: employee.id,
  batchId: "b1", sessionKey: "s1", punchIn: {time: "11:30:00 am"}, punchOut: {time: "1:30:00 pm"},
};

test("recorded targets replace samples and missing measurements do not imply zero", () => {
  const sample = monthlyGoals(mockDb, employee, month, { today, targets: [] });
  assert.equal(sample.sample, true);
  assert.equal(sample.goals.length, 2);
  const recorded = monthlyGoals(mockDb, employee, month, { today, targets: [assigned] });
  assert.equal(recorded.sample, false);
  assert.equal(recorded.score, null);
  assert.equal(recorded.goals[0].actual, "—");
  assert.equal(monthlyGoals(mockDb, employee, "2026-11", {today, targets: [assigned]}).goals.length, 0);
});

test("next action projects the score using only completed punches for this employee and month", () => {
  const trainingSessions = completedTraining([punch, punch, { ...punch, employeeId: "other" },
    { ...punch, date: "2026-11-04" }, { ...punch, sessionKey: "s2", punchOut: null }], employee.id, month);
  assert.equal(Object.keys(trainingSessions.byId).length, 1);
  const { goals, score } = monthlyGoals({ ...mockDb, trainingSessions }, employee, month, {today, targets: [assigned]});
  assert.equal(score, 50);
  assert.match(nextStep(goals, score).text, /2 more training hours.*50% to 100%/);
  assert.equal(nextStep(goals, score).to, "/trainer/teaching-management");
});

test("overachievement does not compensate for unmet targets or promise a bonus", () => {
  const goals = [{reached: true, achievement: 150}, {label: "Enrolled", gap: 1, achievement: 50}];
  assert.equal(nextStep(goals, 75).text, "Enroll 1 more candidate to raise your monthly score from 75% to 100%.");
  assert.match(nextStep(goals.slice(0, 1), 100).text, /full monthly score/);
  assert.equal(percent(99.99), "99.9%");
  assert.equal(nextStep([], null), null);
});
