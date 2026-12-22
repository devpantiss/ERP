import test from "node:test";
import assert from "node:assert/strict";
import { mockDb } from "../src/mock-db/index.js";
import { readLeaveRequests, writeLeaveRequests } from "../src/pages/shared/leaveWorkflow.js";
import { useHrStore } from "../src/stores/hrStore.js";

const employeeId = "EMP-0001";
const id = "LEV-0002";
const form = { type: "Casual Leave", from: "2026-06-01", to: "2026-06-12", reason: "Family visit" };
const { fetchLeaves, updateLeave } = useHrStore.getState();

test("employees can revise unapproved leave in place and resubmit for review", async (t) => {
  const storage = new Map();
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value),
  } });
  const original = structuredClone(mockDb.leaveRequests);
  t.after(() => {
    Object.assign(mockDb.leaveRequests, original);
    if (descriptor) Object.defineProperty(globalThis, "localStorage", descriptor);
    else delete globalThis.localStorage;
  });

  await fetchLeaves({ filters: { employeeId } });
  const row = () => readLeaveRequests().find(request => request.id === id);
  const decide = status => writeLeaveRequests(readLeaveRequests().map(request =>
    request.id === id ? { ...request, status, adminDecision: "Reviewed", superAdminRejectionReason: "Coverage" } : request
  ));
  const appliedOn = row().appliedOn;
  for (const status of ["Pending Admin Review", "Pending Super Admin Review", "Rejected"]) {
    decide(status);
    updateLeave(id, employeeId, { ...form, reason: status });
    assert.equal(row().status, "Pending Admin Review");
    assert.equal(row().days, 12);
    assert.equal(row().appliedOn, appliedOn);
    assert.equal(row().adminDecision, "");
    assert.equal(row().superAdminRejectionReason, "");
    assert.equal(useHrStore.getState().leaves.find(leave => leave.id === id).reason, status);
    assert.equal(readLeaveRequests().filter(request => request.id === id).length, 1);
  }

  assert.throws(() => updateLeave(id, employeeId, { ...form, to: "2026-06-13" }), /balance/);
  assert.throws(() => updateLeave(id, "EMP-0002", form), /no longer/);
  decide("Approved");
  Object.assign(mockDb.leaveRequests, structuredClone(original));
  assert.throws(() => updateLeave(id, employeeId, form), /no longer/);
  await fetchLeaves({ filters: { employeeId } });
  const saved = useHrStore.getState().leaves.find(leave => leave.id === id);
  assert.equal(saved.status, "APPROVED");
  assert.equal(saved.toDate, form.to);
  assert.equal(saved.reason, "Rejected");
});
