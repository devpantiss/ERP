import test from "node:test";
import assert from "node:assert/strict";
import { mockDb } from "../src/mock-db/index.js";
import {
  batchAccess, batchRoster, isComplete, kitItems, prepareDocument, readBatchDocuments, saveBatchDocument,
} from "../src/features/center-documents/batchDocuments.js";

const center = mockDb.users.byId["USR-0007"];
const lead = mockDb.users.byId["USR-0002"];
const admin = mockDb.users.byId["USR-0001"];
const batchId = "BTH-0001";

test("batch documentation restricts editing to assigned Center Incharges and enrolled students", async () => {
  assert.deepEqual(batchAccess(batchId, center), { read: true, edit: true });
  assert.deepEqual(batchRoster(batchId, center).map(student => student.code), ["CND-0001", "CND-0002"]);
  await assert.rejects(readBatchDocuments("BTH-0002", center), /cannot access/);
  await assert.rejects(saveBatchDocument({ batchId, user: center, studentId: "erp-ENR-0003" }), /outside/);
  for (const user of [lead, admin]) {
    assert.deepEqual(batchAccess(batchId, user), { read: true, edit: false });
    await assert.rejects(saveBatchDocument({ batchId, user }), /assigned Center Incharge/);
    await assert.rejects(readBatchDocuments("BTH-0003", user), /cannot access/);
  }
  assert.equal(batchAccess(batchId, mockDb.users.byId["USR-0003"]).read, false);
});

test("PPE tracks partial distribution and requires a date", () => {
  const date = "2026-12-01";
  const kit = items => ({ kind: "ppe", ...prepareDocument("ppe", { items, date }) });
  assert.equal(isComplete(undefined), false);
  assert.equal(isComplete(kit([kitItems[0]])), false);
  assert.equal(isComplete(kit(kitItems)), true);
  assert.throws(() => prepareDocument("ppe", { items: kitItems }), /date/);
});

test("medical files are retained and constrained by type and size", () => {
  const file = new File(["demo"], "certificate.pdf", { type: "application/pdf" });
  assert.equal(prepareDocument("medical", { file }).file.size, file.size);
  assert.throws(() => prepareDocument("medical", {}), /Upload/);
  assert.throws(() => prepareDocument("medical", { file: { name: "x.jpg", type: "text/html", size: 1 } }), /Choose/);
  assert.throws(() => prepareDocument("medical", { file: { name: "x.png", size: 11 * 1024 * 1024 } }), /10 MB/);
});

test("insurance requires a policy and APAAR preserves leading zeros", () => {
  assert.throws(() => prepareDocument("insurance", { policy: " " }), /policy/);
  assert.equal(prepareDocument("insurance", { policy: " SAMPLE " }).policy, "SAMPLE");
  assert.equal(prepareDocument("apaar", { number: "0123 4567 8901" }).number, "012345678901");
  assert.throws(() => prepareDocument("apaar", { number: "abc" }), /12-digit/);
});
