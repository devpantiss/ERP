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
    ["Enrollment", "Insurance", "Kit Distribution", "Training", "Certification", "Placements"]);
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
