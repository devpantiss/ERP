import test from "node:test";
import assert from "node:assert/strict";
import { mockDb } from "../src/mock-db/index.js";
import { transition, canReview, monthEnd, requestBlock } from "../src/features/salary/salaryRequestModel.js";

const users = mockDb.users.byId;
const trainer = users["USR-0003"];
const head = users["USR-0002"];
const admin = users["USR-0001"];
const submit = { type: "submit", month: "2026-12", projectId: "PRJ-0001" };
const project = { type: "approve", stage: "project" };
const final = { type: "approve", stage: "final" };
const raise = previous => transition(previous, submit, trainer, "2026-12-31");

test("requests open on the last calendar day and remain available after month end", () => {
  assert.equal(monthEnd("2028-02"), "2028-02-29");
  assert.equal(monthEnd("2026-02"), "2026-02-28");
  assert.equal(monthEnd("2026-04"), "2026-04-30");
  assert.equal(monthEnd("2026-13"), null);
  assert.throws(() => transition(null, submit, trainer, "2026-12-30"), /open on/);
  assert.equal(transition(null, submit, trainer, "2027-01-01").stage, "project");
  for (const id of ["USR-0003", "USR-0004", "USR-0005", "USR-0007"]) {
    assert.equal(transition(null, submit, users[id], "2026-12-31").stage, "project");
  }
  assert.match(requestBlock(trainer, "PRJ-0001", "2026-05", "2026-06-30"), /payroll/);
  assert.ok(requestBlock(trainer, "PRJ-0002", "2026-06", "2026-06-30"));
  assert.ok(requestBlock(head, "PRJ-0001", "2026-06", "2026-06-30"));
});

test("only the assigned head and then a scoped super admin can approve once", () => {
  const pending = raise();
  assert.throws(() => raise(pending));
  assert.ok(!canReview(pending, admin, "final"));
  assert.throws(() => transition(pending, final, admin));
  assert.throws(() => transition(pending, project, trainer));
  assert.throws(() => transition(pending, project, { ...head, employeeId: "EMP-0009" }));
  const forwarded = transition(pending, project, head);
  assert.equal(forwarded.stage, "final");
  assert.throws(() => transition(forwarded, project, head));
  assert.throws(() => transition(forwarded, final, { ...admin, employeeId: "EMP-0003" }));
  const approved = transition(forwarded, final, admin);
  assert.equal(approved.stage, "approved");
  assert.equal(approved.history.length, 3);
  assert.throws(() => transition(approved, final, admin));
  assert.throws(() => raise(approved));
});

test("returns require a reason and resubmission restarts both approvals", () => {
  const pending = raise();
  assert.throws(() => transition(pending, { type: "return", stage: "project" }, head));
  const forwarded = transition(pending, project, head);
  const returned = transition(forwarded, { type: "return", stage: "final", note: "Check attendance" }, admin);
  assert.equal(returned.stage, "returned");
  const revised = raise(returned);
  assert.equal(revised.stage, "project");
  assert.ok(!canReview(revised, admin, "final"));
  assert.equal(revised.history[2].note, "Check attendance");
});
