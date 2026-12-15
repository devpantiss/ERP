import test from "node:test";
import assert from "node:assert/strict";
import { canAttend, meetingKey, readMeetings, scheduleMeeting, staffRoles, validMeetLink } from "../src/features/meetings/meetingModel.js";

const admin = { id: "admin", role: "SUPER_ADMIN", projects: [{ id: "p1", name: "Skills" }], projectIds: ["p1"] };
const client = { id: "nsdc", role: "CLIENT", projectIds: ["p1"] };
const invite = { clientId: client.id, clientName: "NSDC", projectId: "p1", projectName: "Skills" };
const fields = {
  ...invite, kind: "client", title: "Progress review", date: "2027-01-01", time: "10:30",
  duration: "45", link: "https://meet.google.com/abc-defg-hij", agenda: "Placement targets",
};
const now = Date.parse("2026-12-10T00:00Z");
function createMeeting(changes = {}, viewer = admin) {
  const store = new Map();
  const storage = { getItem: (key) => store.get(key), setItem: (key, value) => store.set(key, value) };
  const record = scheduleMeeting({ ...fields, ...changes }, viewer, [invite], storage, now);
  assert.deepEqual(readMeetings(store.get(meetingKey)), [record]);
  return record;
}

test("client invitation is limited to the organizer, assigned Project Head and selected client", () => {
  const meeting = createMeeting();
  assert.equal(meeting.start, Date.parse("2027-01-01T05:00Z"));
  assert.equal(meeting.end - meeting.start, 45 * 60000);
  assert.equal(meeting.agenda, fields.agenda);
  assert.ok(canAttend(meeting, client));
  assert.ok(canAttend(meeting, admin));
  assert.ok(!canAttend(meeting, { ...client, id: "other" }));
  assert.ok(!canAttend(meeting, { ...admin, role: "PROJECT_HEAD", projectIds: ["p2"] }));
  for (const role of staffRoles) {
    assert.equal(canAttend(meeting, { ...admin, role }), ["SUPER_ADMIN", "PROJECT_HEAD"].includes(role));
  }
});

test("internal invitations reach assigned staff only, never clients, and omit client details", () => {
  const meeting = createMeeting({ kind: "internal" });
  assert.equal(meeting.clientId, undefined);
  assert.equal(meeting.projectName, "Skills");
  assert.equal(meeting.projectId, "p1");
  assert.throws(() => createMeeting({ kind: "internal", projectId: "" }), /assigned project/);
  assert.throws(() => createMeeting({ kind: "internal", projectId: "p2" }), /assigned project/);
  for (const role of staffRoles) assert.ok(!canAttend(meeting, { id: role, role, projectIds: ["p2"] }));
  for (const role of staffRoles) assert.ok(canAttend(meeting, { id: role, role, projectIds: ["p1"] }));
  assert.ok(!canAttend(meeting, client));
  assert.ok(!canAttend(meeting, null));
});

test("only Super Admin may schedule and only for an assigned client and project", () => {
  for (const role of [...staffRoles.slice(1), "CLIENT"]) {
    assert.throws(() => createMeeting({}, { ...admin, role }), /Super Admin/);
  }
  assert.throws(() => createMeeting({ clientId: "other" }), /client and project/);
  assert.throws(() => createMeeting({}, { ...admin, projectIds: [] }), /client and project/);
});

test("meeting details require valid IST scheduling, agenda and a secure Meet URL", () => {
  for (const change of [{ time: "24:00" }, { date: "2027-02-29" }, { date: "2025-01-01" }, { duration: "0" }, { title: " " }, { agenda: "" }, { link: " " }]) {
    assert.throws(() => createMeeting(change));
  }
  for (const link of ["https://meet.google.com.evil.com/abc-defg-hij", "javascript:alert(1)", "http://meet.google.com/abc-defg-hij", "https://meet.google.com/"]) {
    assert.ok(!validMeetLink(link));
  }
  assert.ok(validMeetLink(fields.link + "?authuser=0"));
  assert.ok(validMeetLink("https://meet.google.com/lookup/company"));
});

test("invalid saved data is not overwritten", () => {
  let wrote = false;
  assert.throws(() => scheduleMeeting(fields, admin, [invite], {
    getItem: () => "{", setItem: () => { wrote = true; },
  }, now), /Could not save/);
  assert.equal(wrote, false);
});
