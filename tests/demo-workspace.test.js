import { demoAlerts } from "../src/components/monitoring/demoAlerts.js";
import assert from "node:assert/strict";
import test from "node:test";
import "../src/mock-db/demoWorkspace.js";
import { mockDb, validateMockDb } from "../src/mock-db/index.js";
import { applyRoleScope } from "../src/services/mockApiClient.js";
import { demoProjectFinance } from "../src/features/project-finance/demoProjectFinance.js";
import { validateFinancialPlan } from "../src/features/project-finance/projectFinanceModel.js";
import { readClientVisitSchedules } from "../src/pages/Client/clientVisitSchedules.js";
import { demoMeetings } from "../src/features/meetings/demoMeetings.js";
import { canAttend, validMeetLink } from "../src/features/meetings/meetingModel.js";

const rows = (name) => Object.values(mockDb[name].byId);
const minimum = (records, name) => assert.ok(records.length >= 5, name);

test("workspace fixtures have unique IDs, valid references and scoped rows", () => {
  assert.deepEqual(validateMockDb(), []);
  for (const table of Object.values(mockDb)) assert.equal(new Set(table.allIds).size, table.allIds.length);
  const user = mockDb.users.byId["USR-0007"];
  for (const key of ["batches", "enrollments", "placementDrives", "exposureVisits", "procurements", "invoices"]) {
    const records = applyRoleScope(key, rows(key), user);
    minimum(records, key);
    assert.ok(records.every((row) => row.centerId === "CTR-0001"));
  }
  for (const batch of rows("batches")) {
    minimum(rows("enrollments").filter((entry) => entry.batchId === batch.id), batch.id);
  }
  for (const employee of rows("employees")) {
    for (const key of ["salaries", "tourRequests", "leaveRequests", "reimbursements"]) {
      minimum(rows(key).filter((entry) => entry.employeeId === employee.id), employee.id + key);
    }
  }
});

test("sample finance rows keep every plan balanced", () => {
  const { plans, expenses } = demoProjectFinance(mockDb);
  for (const project of rows("projects")) {
    const plan = plans[project.id];
    minimum(plan.tranches, project.id);
    minimum(expenses[project.id], project.id);
    assert.equal(validateFinancialPlan(plan, project), "");
  }
});

test("demo schedules stay in the assigned client and project", () => {
  const storage = { getItem: () => null };
  for (const id of ["nsdc", "tata-steel-foundation", "mord"]) {
    const visits = readClientVisitSchedules(id, storage);
    for (const status of ["Scheduled", "Completed"]) minimum(visits.filter((record) => record.status === status), id);
    const viewer = { role: "CLIENT", id, projectIds: [visits[0].projectId] };
    const meetings = demoMeetings(rows("projects")).filter((record) => canAttend(record, viewer));
    minimum(meetings, id);
    assert.ok(meetings.every((row) => row.demo && row.kind === "client" && row.clientId === id && validMeetLink(row.link)));
  }
  assert.deepEqual(readClientVisitSchedules("new-account", storage), []);
});

test("demo meetings include upcoming and past sessions even across a year boundary", () => {
  const now = Date.parse("2027-12-31T23:45:00+05:30");
  const meetings = demoMeetings([{ id: "PRJ-0001", name: "Skills" }], now);
  for (const kind of ["internal", "client"]) {
    const sessions = meetings.filter((item) => item.kind === kind);
    assert.ok(sessions.some((item) => item.end <= now));
    assert.ok(sessions.some((item) => item.start > now));
    assert.ok(sessions.every((item) => validMeetLink(item.link)));
  }
});

test("demo alerts cover each category and stay within their active project and center", () => {
  const centers = rows("centers");
  const open = new Set(["PRJ-0001"]);
  const alerts = demoAlerts(open, centers, Date.parse("2026-12-31T19:00Z"));
  assert.equal(new Set(alerts.map((item) => item.id)).size, alerts.length);
  assert.ok(alerts.every((item) => item.demo && !item.href && item.centerId === "CTR-0001" && open.has(item.projectId)));
  assert.deepEqual(new Set(alerts.filter((item) => !item.resolution).map((item) => item.category)),
    new Set(["Staffing", "Invoice", "Delivery", "Delay", "Performance", "Approval"]));
  assert.ok(alerts.some((item) => item.resolution?.note));
  assert.equal(alerts.find((item) => item.severity === "Overdue").date, "2026-12-30");
  assert.deepEqual(demoAlerts(new Set(["PRJ-0002"]), centers), []);
  assert.deepEqual(demoAlerts(open, centers.filter((center) => center.id !== "CTR-0001")), []);
});
