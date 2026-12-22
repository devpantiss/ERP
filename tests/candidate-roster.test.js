import { attendanceTotals, rosterAttendance } from "../src/lms/services/attendance.ts";
import { batchStudents } from "../src/features/student-access/accessModel.js";

import test from "node:test";
import assert from "node:assert/strict";
import { mockDb } from "../src/mock-db/index.js";
import { candidateRosterTabs } from "../src/features/candidate-roster/rosterTabs.js";
import {
  MAX_CERTIFICATE_BYTES, batchCertificateAccess, batchEnrollments, certificateFileType,
  issuedCertificate, readBatchCertificateDocuments, uploadBatchCertificate,
} from "../src/utils/certificationDocuments.js";

test("the shared roster opens at enrollment and places certification before placements", () => {
  assert.deepEqual(candidateRosterTabs.map(({ label }) => label),
    ["Enrollment", "Insurance", "Kit Distribution", "Attendance", "Training", "Certification", "Placements"]);
});

test("certificate access follows the assigned vertical and center", () => {
  const users = mockDb.users.byId;
  assert.deepEqual(batchCertificateAccess("BTH-0001", users["USR-0001"]), { read: true, upload: true });
  assert.deepEqual(batchCertificateAccess("BTH-0003", users["USR-0001"]), { read: false, upload: false });
  assert.deepEqual(batchCertificateAccess("BTH-0001", users["USR-0007"]), { read: true, upload: false });
  assert.deepEqual(batchCertificateAccess("BTH-0002", users["USR-0007"]), { read: false, upload: false });
  assert.deepEqual(batchCertificateAccess("BTH-0001", users["USR-0002"]), { read: false, upload: false });
});

test("certificate upload rejects center users and candidates outside the selected batch", async () => {
  const users = mockDb.users.byId;
  await assert.rejects(uploadBatchCertificate({ batchId: "BTH-0001", candidateId: "CND-0002", user: users["USR-0007"] }), /Only the Super Admin/);
  await assert.rejects(uploadBatchCertificate({ batchId: "BTH-0001", candidateId: "CND-0003", user: users["USR-0001"] }), /outside the selected batch/);
  await assert.rejects(readBatchCertificateDocuments("BTH-0002", users["USR-0007"]), /cannot open certificates/);
  assert.deepEqual(batchEnrollments("BTH-0001").map(({ candidateId }) => candidateId), ["CND-0001", "CND-0002"]);
  assert.equal(issuedCertificate("CND-0002", "BTH-0001").certificateNumber, "CERT-2026-0001");
  assert.equal(issuedCertificate("CND-0002", "BTH-0002"), undefined);
});

test("certificate files accept common document formats within the upload limit", () => {
  assert.equal(certificateFileType({ name: "certificate.PDF", type: "", size: 1024 }), "application/pdf");
  assert.throws(() => certificateFileType({ name: "certificate.pdf", type: "text/html", size: 1024 }), /Choose a PDF/);
  assert.throws(() => certificateFileType({ name: "certificate.png", type: "image/png", size: 0 }), /non-empty file/);
  assert.throws(() => certificateFileType({ name: "certificate.jpeg", type: "image/jpeg", size: MAX_CERTIFICATE_BYTES + 1 }), /up to 10 MB/);
});

test("attendance uses the LMS enrollment key and excludes unrelated records and private evidence", () => {
  const { id } = batchStudents("BTH-0001")[0];
  assert.equal(id, "erp-ENR-0001");
  const punchIn = { timestamp: 1000, photo: "private", location: { latitude: 12 } };
  const mark = { batchId: "BTH-0001", studentId: id, day: "2026-06-01", sessions: { s1: { punchIn } } };
  const read = record => rosterAttendance(record, mark.batchId, id, mark.day);
  for (const record of [undefined, { ...mark, batchId: "BTH-0002" }, { ...mark, studentId: "other" }, { ...mark, day: "2026-06-02" }]) {
    assert.equal(read(record), null);
  }
  assert.equal(read(mark).status, "PARTIAL");
  assert.equal(read(mark).sessions[0].checkedInAt, new Date(1000).toISOString());
  assert.equal(read(mark).sessions[0].checkedOutAt, null);
  assert.doesNotMatch(JSON.stringify(read(mark)), /photo|location|private/);
  const session = { punchIn, punchOut: { ...punchIn, timestamp: 2000 } };
  assert.equal(read({ ...mark, sessions: { s1: session, s2: session, s3: session } }).status, "COMPLETE");
  assert.equal(read({ ...mark, sessions: undefined, legacy: punchIn }).status, "DAILY_CHECK_IN");
});

test("cumulative scores count distinct completed batch sessions since enrollment through the cutoff", () => {
  const students = [{ id: "a" }, { id: "b" }, { id: "late", date: "2026-06-02" }, { id: "none" }];
  const totals = attendanceTotals(students, "A", "2026-06-03");
  const complete = { punchIn: {}, punchOut: {} };
  const mark = (studentId, day, sessions, batchId = "A") =>
    totals.add({ studentId, batchId, day: "2026-06-0" + day, sessions });
  mark("a", 1, { s1: { punchIn: {} } });
  mark("b", 1, undefined);
  mark("late", 1, { s1: complete });
  mark("a", 4, { s1: complete });
  mark("outsider", 1, { s1: complete });
  mark("b", 2, { s1: complete }, "B");
  assert.equal(totals.score("a").percent, null);
  mark("a", 2, { s1: complete, s2: complete });
  mark("late", 2, { s1: complete, s2: { punchIn: {} } });
  mark("b", 3, { s1: complete });
  assert.deepEqual(totals.score("a"), { completed: 2, possible: 3, days: 1, percent: 66.7 });
  assert.equal(totals.score("none").percent, 0);
  assert.equal(totals.score("late").percent, 33.3);
});

test("students joining later are scored only on sessions after enrollment", () => {
  const totals = attendanceTotals([{ id: "first" }, { id: "late", date: "2026-06-02" }], "A", "2026-06-02");
  const sessions = { s1: { punchIn: {}, punchOut: {} } };
  totals.add({ studentId: "first", batchId: "A", day: "2026-06-01", sessions });
  assert.equal(totals.score("late").percent, null);
  totals.add({ studentId: "late", batchId: "A", day: "2026-06-02", sessions });
  assert.equal(totals.score("first").percent, 50);
  assert.equal(totals.score("late").percent, 100);
});
