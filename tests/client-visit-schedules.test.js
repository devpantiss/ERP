import assert from "node:assert/strict";
import test from "node:test";
import { readClientVisitSchedules, saveClientVisitSchedule } from "../src/pages/Client/clientVisitSchedules.js";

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
