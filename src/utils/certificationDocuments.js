import { getRoleScopes, mockDb } from "../mock-db/index.js";

export const CERTIFICATE_CHANNEL = "skillaxis:batch-certificates";
export const MAX_CERTIFICATE_BYTES = 10 * 1024 * 1024;
const STORE = "documents";
const types = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg" };

export function batchCertificateAccess(batchId, user, db = mockDb) {
  const batch = db.batches.byId[batchId];
  const project = db.projects.byId[batch?.projectId];
  const scope = getRoleScopes(user, db);
  const upload = Boolean(project && scope.roleCodes.includes("SUPER_ADMIN") && scope.schoolIds.includes(project.schoolId));
  const read = upload || Boolean(batch && scope.roleCodes.includes("CENTER_INCHARGE") && scope.centerIds.includes(batch.centerId));
  return { read, upload };
}

export function batchEnrollments(batchId, db = mockDb) {
  const batch = db.batches.byId[batchId];
  if (!batch) return [];
  return Object.values(db.enrollments.byId).filter((row) => row.batchId === batchId &&
    row.projectId === batch.projectId && row.centerId === batch.centerId && db.candidates.byId[row.candidateId]);
}

export function issuedCertificate(candidateId, batchId, db = mockDb) {
  const enrollments = Object.values(db.enrollments.byId).filter((row) => row.candidateId === candidateId);
  return Object.values(db.certifications.byId).find((row) => {
    if (row.candidateId !== candidateId) return false;
    const recordedBatch = db.assessments.byId[row.assessmentId]?.batchId;
    return recordedBatch ? recordedBatch === batchId : enrollments.length === 1 && enrollments[0].batchId === batchId;
  });
}

export function certificateFileType(file) {
  const type = types[file?.name?.split(".").at(-1)?.toLowerCase()];
  if (!type || (file.type && file.type !== type && file.type !== "application/octet-stream")) {
    throw new Error("Choose a PDF, PNG, or JPEG certificate.");
  }
  if (!file.size || file.size > MAX_CERTIFICATE_BYTES) throw new Error("Choose a non-empty file up to 10 MB.");
  return type;
}

function openDatabase() {
  if (!globalThis.indexedDB) throw new Error("This browser cannot store certificate files.");
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("skillaxis-certificates", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: ["batchId", "candidateId"] }).createIndex("batchId", "batchId");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function certificateTransaction(mode, operation) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = operation(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error || new Error("Certificate storage was interrupted."));
    });
  } finally {
    db.close();
  }
}

export async function readBatchCertificateDocuments(batchId, user) {
  if (!batchCertificateAccess(batchId, user).read) throw new Error("You cannot open certificates for this batch.");
  const candidateIds = new Set(batchEnrollments(batchId).map((row) => row.candidateId));
  const records = await certificateTransaction("readonly", (store) => store.index("batchId").getAll(batchId));
  return records.filter((record) => candidateIds.has(record.candidateId));
}

export async function uploadBatchCertificate({ batchId, candidateId, file, user }) {
  if (!batchCertificateAccess(batchId, user).upload) throw new Error("Only the Super Admin for this vertical can upload certificates.");
  if (!batchEnrollments(batchId).some((row) => row.candidateId === candidateId)) throw new Error("This candidate is outside the selected batch.");
  const type = certificateFileType(file);
  const record = {
    batchId, candidateId, name: file.name, type, file: new Blob([file], { type }),
    uploadedBy: user.id, uploadedAt: new Date().toISOString(),
  };
  await certificateTransaction("readwrite", (store) => store.put(record));
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel(CERTIFICATE_CHANNEL);
    channel.postMessage(batchId);
    channel.close();
  }
}
