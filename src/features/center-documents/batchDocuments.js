import { getRoleScopes, mockDb } from "../../mock-db/index.js";
import { batchStudents } from "../student-access/accessModel.js";
import { certificateFileType } from "../../utils/certificationDocuments.js";
import { documentationAccess, documentationTransaction } from "./centerDocumentationStore.js";

export const categories = {
  ppe: "PPE Kit",
  medical: "Medical Certificate",
  insurance: "Insurance",
  apaar: "APAAR ID",
};
export const kitItems = ["Safety kit", "Shoes", "Uniform", "Training kit"];
export const batchChannel = "skillaxis:batch-documentation";

export function batchAccess(batchId, user, db = mockDb) {
  const batch = db.batches.byId[batchId];
  const project = db.projects.byId[batch?.projectId];
  if (!project || db.centers.byId[batch.centerId]?.projectId !== project.id) return { read: false, edit: false };
  const scope = getRoleScopes(user, db);
  const assigned = scope.roleCodes.includes("CENTER_INCHARGE") &&
    scope.projectIds.includes(project.id) && scope.centerIds.includes(batch.centerId);
  return {
    read: assigned || documentationAccess(project.id, batch.centerId, user, db).read,
    edit: assigned && !["CLOSED", "CANCELLED", "COMPLETED"].includes(project.status?.toUpperCase()),
  };
}

export function batchRoster(batchId, user) {
  if (!batchAccess(batchId, user).read) throw new Error("You cannot access this batch.");
  return batchStudents(batchId);
}

function attachment(file, imageOnly = false) {
  const type = certificateFileType(file);
  if (!["image/jpeg", "image/png", "application/pdf"].includes(type) || (imageOnly && type === "application/pdf")) {
    throw new Error("Choose a PNG or JPEG image.");
  }
  return { name: file.name, file: new Blob([file], { type }) };
}

export function prepareDocument(kind, values) {
  switch (kind) {
    case "ppe": {
      const items = kitItems.filter(item => values.items.includes(item));
      if (!items.length || !values.date) throw new Error("Select issued items and the issue date.");
      return { items, date: values.date, size: values.size, ...(values.file && attachment(values.file, true)) };
    }
    case "medical":
      if (!values.file) throw new Error("Upload a medical certificate.");
      return attachment(values.file);
    case "insurance":
      if (!values.policy?.trim()) throw new Error("Enter a policy number.");
      return { policy: values.policy.trim(), insurer: values.insurer?.trim() };
    case "apaar": {
      const number = values.number?.replace(/\s/g, "");
      if (!/^\d{12}$/.test(number)) throw new Error("Enter a 12-digit APAAR ID.");
      return { number };
    }
    default:
      throw new Error("Unknown documentation category.");
  }
}

export function isComplete(record) {
  return Boolean(record && (record.kind !== "ppe" || record.items.length === kitItems.length));
}

export async function readBatchDocuments(batchId, user) {
  const ids = new Set(batchRoster(batchId, user).map(student => student.id));
  return documentationTransaction("readonly", ["batchDocuments"], (tx, done) => {
    const request = tx.objectStore("batchDocuments").index("batchId").getAll(batchId);
    request.onsuccess = () => done(request.result.filter(record => ids.has(record.studentId)));
  });
}

export async function saveBatchDocument({ batchId, studentId, kind, values, user, version }) {
  if (!batchAccess(batchId, user).edit) throw new Error("Only the assigned Center Incharge can update this batch.");
  if (!batchRoster(batchId, user).some(student => student.id === studentId)) throw new Error("Student is outside this batch.");
  const data = prepareDocument(kind, values);
  const record = { batchId, studentId, kind, ...data, updatedBy: user.id, updatedAt: new Date().toISOString(), version: crypto.randomUUID() };
  await documentationTransaction("readwrite", ["batchDocuments"], (tx, done, fail) => {
    const store = tx.objectStore("batchDocuments");
    const request = store.get([batchId, studentId, kind]);
    request.onsuccess = () => {
      const previous = request.result;
      if (previous?.version !== version) return fail(new Error("This record changed. Reopen it to review the latest details."));
      if (kind === "ppe" && previous?.file && !record.file) {
        record.file = previous.file;
        record.name = previous.name;
      }
      store.put(record);
      done(record);
    };
  });
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel(batchChannel);
    channel.postMessage(batchId);
    channel.close();
  }
  return record;
}
