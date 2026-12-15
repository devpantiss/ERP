import assert from "node:assert/strict";
import test from "node:test";
import { readVisitRequests, updateVisit, readClientVisitSchedules, saveClientVisitSchedule } from "../src/pages/Client/clientVisitSchedules.js";

const slot = {
  clientId: "client-one",
  projects: [{ id: "PRJ-1", centers: [{ id: "CTR-1" }] }],
  centerId: "CTR-1",
  date: "2026-12-18",
  time: "10:30",
  now: Date.parse("2026-12-18T04:59:00Z"),
  id: "schedule-1",
};

function memoryStorage() {
  const entries = new Map();
  return { getItem: (key) => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value) };
}

test("a client schedule saves in its own account and repeated saves of the same slot are idempotent", () => {
  const storage = memoryStorage();
  const record = saveClientVisitSchedule(slot, storage);
  assert.equal(record.projectId, "PRJ-1");
  assert.equal(record.status, "Scheduled");
  assert.equal(saveClientVisitSchedule({ ...slot, id: "schedule-2" }, storage).id, record.id);
  assert.deepEqual(readClientVisitSchedules(slot.clientId, storage), [record]);
  assert.deepEqual(readClientVisitSchedules("client-two", storage), []);
});

test("scheduling checks center scope and validates the date and time in IST", () => {
  const storage = memoryStorage();
  assert.throws(() => saveClientVisitSchedule({ ...slot, centerId: "OTHER" }, storage), /assigned projects/);
  assert.throws(() => saveClientVisitSchedule({ ...slot, date: "2027-02-30" }, storage), /future visit date/);
  assert.throws(() => saveClientVisitSchedule({ ...slot, time: "10:29" }, storage), /future visit date/);
  assert.deepEqual(readClientVisitSchedules(slot.clientId, storage), []);
});

test("unreadable schedule storage is preserved", () => {
  const storage = { getItem: () => "{", setItem: () => assert.fail("Unrecognized data should not be replaced.") };
  assert.throws(() => saveClientVisitSchedule(slot, storage), /could not be saved/);
});

const projects = [{ ...slot.projects[0], fundingAgency: "NSDC" }];
const accounts = [{ id: slot.clientId, name: "NSDC" }];
const photo = "data:image/jpeg;base64,YWJj";

test("confirmation, completion and photos update a single client history record", () => {
  const storage = memoryStorage();
  saveClientVisitSchedule(slot, storage);
  const read = () => readVisitRequests(accounts, projects, storage).visits[0];
  const update = (status, photos = []) => updateVisit({ projects, visit: read(), userId: "head", status, photos }, storage);
  const original = read();
  assert.equal(original.title, "NSDC");
  assert.throws(() => update("Completed"), /not allowed/);
  update("Confirmed");
  assert.equal(saveClientVisitSchedule(slot, storage).status, "Confirmed");
  assert.throws(() => updateVisit({ visit: original, projects, userId: "head", status: "Confirmed" }, storage), /changed/);
  update("Completed", [photo]);
  update("Completed", [photo]);
  const visits = readClientVisitSchedules(slot.clientId, storage);
  assert.equal(visits.length, 1);
  assert.equal(visits[0].confirmedBy, "head");
  assert.equal(visits[0].status, "Completed");
  assert.deepEqual(visits[0].photos, [photo, photo]);
  assert.throws(() => update("Completed", ["data:text/html,invalid"]), /valid visit photos/);
  assert.throws(() => update("Completed", Array(5).fill(photo)), /six/);
  assert.equal(read().photos.length, 2);
});

test("visit tracking checks client, project and center scope and limits super admin to confirmation", () => {
  const storage = memoryStorage();
  saveClientVisitSchedule(slot, storage);
  const outside = [{ ...projects[0], centers: [] }];
  assert.deepEqual(readVisitRequests(accounts, outside, storage).visits, []);
  assert.deepEqual(readVisitRequests([{ ...accounts[0], name: "Other" }], projects, storage).visits, []);
  assert.deepEqual(readVisitRequests([{ ...accounts[0], projectIds: ["other"] }], projects, storage).visits, []);
  const visit = readVisitRequests(accounts, projects, storage).visits[0];
  const input = { projects, userId: "admin", superAdmin: true, status: "Confirmed", visit };
  assert.throws(() => updateVisit({ ...input, projects: outside }, storage), /unavailable/);
  assert.throws(() => updateVisit({ ...input, photos: [photo] }, storage), /not allowed/);
  updateVisit(input, storage);
  assert.equal(readClientVisitSchedules(slot.clientId, storage)[0].confirmedBy, "admin");
});
