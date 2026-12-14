import test from "node:test";
import assert from "node:assert/strict";
import { mockDb } from "../src/mock-db/index.js";
import {
  changeDocumentation, documentationAccess, documentationFileType, readDocumentation, startupDocuments, updateDocumentation,
} from "../src/features/center-documents/centerDocumentationStore.js";

test("only assigned Project Heads submit and in-scope Super Admins approve", async () => {
  const lead = mockDb.users.byId["USR-0002"];
  const admin = mockDb.users.byId["USR-0001"];
  const centerIncharge = mockDb.users.byId["USR-0007"];
  assert.deepEqual(documentationAccess("PRJ-0001", "CTR-0001", lead), { read: true, submit: true, approve: false });
  assert.deepEqual(documentationAccess("PRJ-0001", "CTR-0001", admin), { read: true, submit: false, approve: true });
  assert.equal(documentationAccess("PRJ-0002", "CTR-0001", admin).read, false);
  assert.equal(documentationAccess("PRJ-0003", "CTR-0003", admin).read, false);
  await assert.rejects(readDocumentation("PRJ-0001", "CTR-0001", centerIncharge), /cannot access/);
  await assert.rejects(changeDocumentation({ projectId: "PRJ-0001", centerId: "CTR-0001", user: lead }), /outside your role/);
});

test("startup requires the current versions at every center and stays recorded after later revisions", () => {
  const at = "2026-12-11T08:00:00Z";
  let record = { projectId: "test", centers: {} };
  const update = (centerId, kind, expectedVersion, submission, date = at) => updateDocumentation(record, {
    centerId, kind, expectedVersion, submission, actorId: "user", at: date,
    pendingStartup: true, requiredCenterIds: ["one", "two"],
  });

  for (const centerId of ["one", "two"]) {
    for (const [kind] of startupDocuments) {
      record = update(centerId, kind, null, { version: "v1" });
      record = update(centerId, kind, "v1");
    }
    if (centerId === "one") assert.equal(record.startedAt, null);
  }
  assert.equal(record.startedAt, at);
  record = update("one", "hr", "v1", { version: "v2" }, "2026-12-12T08:00:00Z");
  assert.equal(record.centers.one.hr.status, "PENDING");
  assert.equal(record.centers.one.hr.approvedAt, undefined);
  assert.equal(record.startedAt, at);
  assert.throws(() => update("one", "hr", "v1"), /document changed/);
  record = update("one", "hr", "v2");
  assert.equal(record.centers.one.hr.status, "APPROVED");
  assert.throws(() => update("one", "hr", "v2"), /no longer pending/);
});

test("documentation accepts PDF and Office files within the upload size limit", () => {
  assert.equal(documentationFileType({ name: "plan.PDF", size: 100 }), "application/pdf");
  assert.match(documentationFileType({ name: "plan.xlsx", size: 100 }), /spreadsheet/);
  assert.throws(() => documentationFileType({ name: "plan.__proto__", size: 100 }), /Choose a PDF/);
  assert.throws(() => documentationFileType({ name: "plan.pdf", type: "text/html", size: 100 }), /Choose a PDF/);
  assert.throws(() => documentationFileType({ name: "plan.docx", size: 0 }), /non-empty/);
});
