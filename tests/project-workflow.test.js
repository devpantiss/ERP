import test from "node:test";
import assert from "node:assert/strict";
import { advanceProjectClosure } from "../src/features/project-finance/projectClosure.js";
import { clientEventRows, projectEventRows, summarizeRecordedEvents } from "../src/features/project-events/projectEventRows.js";
import { buildProjectAlerts, changeAlertResolution, readAlertActivity, readAlertResolutions } from "../src/components/monitoring/projectAlerts.js";
import { mockDb } from "../src/mock-db/index.js";

test("closure requires a lead request and retains decisions through return and resubmission", () => {
  assert.throws(() => advanceProjectClosure(undefined, "APPROVED", "", "admin"));
  const requested = advanceProjectClosure(undefined, "REQUESTED", "Review delivery", "lead");
  assert.throws(() => advanceProjectClosure(requested, "RETURNED", " ", "admin"));
  const returned = advanceProjectClosure(requested, "RETURNED", "Check finance", "admin");
  const resubmitted = advanceProjectClosure(returned, "REQUESTED", "Finance checked", "lead");
  const approved = advanceProjectClosure(resubmitted, "APPROVED", "", "admin");
  assert.deepEqual(approved.history.map(({ action, actorId }) => [action, actorId]), [
    ["REQUESTED", "lead"], ["RETURNED", "admin"], ["REQUESTED", "lead"], ["APPROVED", "admin"],
  ]);
  assert.throws(() => advanceProjectClosure(approved, "REQUESTED", "Again", "lead"));
});

test("pending approvals and staffing alerts stay in project scope and follow source changes", () => {
  const project = mockDb.projects.byId["PRJ-0001"];
  const center = mockDb.centers.byId["CTR-0001"];
  const scope = { db: mockDb, projects: [project], centers: [center] };
  const lead = buildProjectAlerts({ ...scope, level: "project", teams: { [center.id]: {} } });
  assert.ok(lead.some((alert) => alert.id === "approval-salaries-PRJ-0001"));
  assert.ok(lead.some((alert) => alert.id === "staff-CTR-0001"));
  assert.ok(lead.every((alert) => alert.projectId === project.id));
  const vertical = buildProjectAlerts({ ...scope, level: "vertical", closures: { [project.id]: { status: "REQUESTED" } } });
  assert.ok(vertical.some((alert) => alert.id === "closure-PRJ-0001"));
  assert.ok(!vertical.some((alert) => alert.id === "approval-placementDrives-PRJ-0001"));
  const closed = buildProjectAlerts({ ...scope, projects: [{ ...project, status: "CLOSED" }], level: "vertical" });
  assert.ok(closed.every((alert) => alert.category === "Approval" && alert.id !== "closure-PRJ-0001"));
});

test("manual alert resolution requires evidence, is user scoped, and can be reopened", () => {
  const storage = new Map();
  const adapter = { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) };
  const alert = { id: "batch-1", resolutionKey: "batch-1:2026-12-01" };
  assert.throws(() => changeAlertResolution("user", alert, " ", adapter));
  assert.throws(() => changeAlertResolution("user", { ...alert, href: "/approvals" }, "Done", adapter));
  changeAlertResolution("user", alert, "Verified the reschedule", adapter);
  assert.equal(readAlertResolutions("user", adapter)[alert.resolutionKey].note, "Verified the reschedule");
  assert.deepEqual(readAlertResolutions("other", adapter), {});
  changeAlertResolution("user", alert, null, adapter);
  assert.deepEqual(readAlertResolutions("user", adapter), {});
  const history = readAlertActivity("user", adapter)[alert.resolutionKey].history;
  assert.deepEqual(history.map(({ action }) => action), ["Resolved", "Reopened"]);
  assert.equal(history[0].note, "Verified the reschedule");
  assert.throws(() => changeAlertResolution("user", alert, null, adapter), /alert changed/);
});

test("event tabs combine real source records and scoped manually recorded events", () => {
  const saved = [
    { id: "parent-1", projectId: "PRJ-0001", centerId: "CTR-0001", kind: "parents", date: "2026-12-01" },
    { id: "parent-2", projectId: "PRJ-0002", centerId: "CTR-0002", kind: "parents", date: "2026-12-01" },
  ];
  const events = projectEventRows(mockDb, "PRJ-0001", ["CTR-0001"], saved);
  assert.deepEqual(new Set(events.map((row) => row.kind)), new Set(["community", "placement", "exposure", "parents"]));
  assert.ok(events.every((row) => row.centerId === "CTR-0001"));
  assert.ok(events.some((row) => row.id === "DRV-0001"));
});

test("client events omit individual verification visits and staff-only event fields", () => {
  const events = clientEventRows([
    { id: "internal", kind: "community", title: "Candidate verification visit" },
    { id: "published", kind: "community", title: "Community mobilization visit", owner: "Staff member", notes: "Internal", documents: [{ name: "Attachment" }], location: "Private location", centerId: "CTR-0001" },
  ]);
  assert.equal(events.length, 1);
  assert.equal(events[0].title, "Community engagement");
  assert.equal(events[0].centerId, "CTR-0001");
  assert.equal(events[0].location, undefined);
  assert.ok(["notes", "owner", "documents"].every((field) => !(field in events[0])));
});

test("client event metrics count records by status and count each center once", () => {
  const rows = clientEventRows([
    { kind: "community", title: "Candidate verification visit", status: "Completed", centerId: "internal" },
    { kind: "parents", status: "Completed", centerId: "A" },
    { kind: "placement", status: "SCHEDULED", centerId: "A" },
    { kind: "exposure", status: "CANCELLED", centerId: "B" },
  ]);
  assert.deepEqual(summarizeRecordedEvents(rows), { recorded: 3, scheduled: 1, completed: 1, centers: 2 });
  assert.deepEqual(summarizeRecordedEvents([]), { recorded: 0, scheduled: 0, completed: 0, centers: 0 });
});
