import assert from "node:assert/strict";
import test from "node:test";
import { mockDb } from "../src/mock-db/index.js";
import { openBatchSessions, reviewBatches, sessions, trainerBatches, trainingDay, validatePhotos } from "../src/features/project-details/sessionPhotos.js";

const users = mockDb.users.byId;
const centers = Object.values(mockDb.centers.byId);

test("the training day switches at midnight in India", () => {
  assert.equal(trainingDay(new Date("2026-10-02T18:29:59Z")), "2026-10-02");
  assert.equal(trainingDay(new Date("2026-10-02T18:30:00Z")), "2026-10-03");
  assert.deepEqual(sessions.map(s => s.category), ["Class", "Class", "Practical"]);
});

test("only the assigned trainer can submit and only authorized managers see their batches", () => {
  const trainer = users["USR-0003"];
  assert.ok(trainerBatches(trainer).some(batch => batch.id === "BTH-0001"));
  assert.ok(!trainerBatches(trainer).some(batch => batch.id === "BTH-0002"));
  assert.deepEqual(trainerBatches(users["USR-0002"]), []);
  assert.deepEqual(reviewBatches(trainer, "PRJ-0001", centers), []);
  for (const id of ["USR-0001", "USR-0002", "USR-0007"]) {
    assert.ok(reviewBatches(users[id], "PRJ-0001", centers).some(batch => batch.id === "BTH-0001"));
    assert.deepEqual(reviewBatches(users[id], "PRJ-0001", []), []);
  }
  assert.deepEqual(reviewBatches(users["USR-0007"], "PRJ-0002", centers), []);
  assert.deepEqual(reviewBatches(users["USR-0002"], "PRJ-0002", centers), []);
});

test("empty, excessive, unsupported and oversized photo submissions are rejected", async () => {
  await assert.rejects(validatePhotos([]), /1–5/);
  await assert.rejects(validatePhotos(Array(6)), /1–5/);
  await assert.rejects(validatePhotos([{type: "image/svg+xml", size: 100}]), /JPG/);
  await assert.rejects(validatePhotos([{type: "image/jpeg", size: 11 * 1024 * 1024}]), /10 MB/);
});

test("punch-out matches the trainer, session, date and assigned batch, excluding closed punches", () => {
  const first = mockDb.batches.byId["BTH-0001"];
  const second = { ...first, id: "other" };
  const row = {
    subjectType: "EMPLOYEE", subjectId: "EMP-0001", sessionKey: "s1", date: "2026-10-03",
    projectId: first.projectId, centerId: first.centerId, batchId: first.id, punchIn: { time: "09:10" },
  };
  const options = records => openBatchSessions(records, [first, second], row.subjectId, row.date, row.sessionKey);
  assert.deepEqual(options([row, { ...row, batchId: second.id }, { ...row, punchOut: {} }]),
    [{ batch: second, punchIn: row.punchIn }]);
  for (const field of ["subjectId", "sessionKey", "date", "projectId", "centerId", "batchId"]) {
    assert.deepEqual(options([{ ...row, [field]: "unrelated" }]), []);
  }
});
