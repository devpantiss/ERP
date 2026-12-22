import { getRoleScopes, mockDb } from "../../mock-db/index.js";
import { applyRoleScope } from "../../services/mockApiClient.js";

export const sessions = [
  { key: "s1", label: "09:00–11:00", start: "09:00", title: "Theory Classes", category: "Class" },
  { key: "s2", label: "11:30–13:30", start: "11:30", title: "Theory Classes", category: "Class" },
  { key: "s3", label: "14:30–16:30", start: "14:30", title: "Practical / Lab Session", category: "Practical" },
];

export function trainingDay(date = new Date()) {
  return date.toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
}

export function trainerBatches(user) {
  const scope = getRoleScopes(user, mockDb);
  if (!scope.roleCodes.includes("TRAINER")) return [];
  return Object.values(mockDb.batches.byId).filter(batch =>
    scope.batchIds.includes(batch.id) || batch.trainerEmployeeId === scope.employeeId);
}

export function reviewBatches(user, projectId, centers) {
  const scope = getRoleScopes(user, mockDb);
  if (!scope.roleCodes.some(role => ["PROJECT_HEAD", "CENTER_INCHARGE", "SUPER_ADMIN"].includes(role))) return [];
  return applyRoleScope("batches", Object.values(mockDb.batches.byId), user)
    .filter(batch => batch.projectId === projectId && centers.some(center => center.id === batch.centerId));
}

export async function validatePhotos(files) {
  if (!files.length || files.length > 5) throw new Error("Choose 1–5 photos for this session.");
  for (const file of files) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || !file.size || file.size > 10 * 1024 * 1024) {
      throw new Error("Use JPG, PNG or WebP photos up to 10 MB each.");
    }
    try {
      const bitmap = await createImageBitmap(file);
      bitmap.close();
    } catch {
      throw new Error("One of the photos could not be opened. Choose another image.");
    }
  }
}

// Keep attendance selfies and location out of the project photo store.
async function transaction(stores, mode, run) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open("skillaxis-training-sessions", 1);
    request.onupgradeneeded = () => {
      const keyPath = ["employeeId", "batchId", "date", "sessionKey"];
      request.result.createObjectStore("punches", { keyPath }).createIndex("trainer", ["employeeId", "batchId"]);
      request.result.createObjectStore("photos", { keyPath }).createIndex("day", ["projectId", "centerId", "batchId", "date"]);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      const request = run(tx);
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export function readPunches(employeeId, batchId) {
  return transaction(["punches"], "readonly", tx =>
    tx.objectStore("punches").index("trainer").getAll([employeeId, batchId]));
}

export function openBatchSessions(records, batches, employeeId, date, sessionKey) {
  return batches.flatMap(batch => {
    const record = records.findLast(row => row?.subjectType === "EMPLOYEE" &&
      row.subjectId === employeeId && row.date === date && row.sessionKey === sessionKey &&
      row.batchId === batch.id && row.projectId === batch.projectId && row.centerId === batch.centerId);
    return record?.punchIn && !record.punchOut ? [{ batch, punchIn: record.punchIn }] : [];
  });
}

export async function readOpenSessions(batches, employeeId, date, sessionKey, records) {
  const punches = await Promise.all(batches.map(batch =>
    transaction(["punches"], "readonly", tx =>
      tx.objectStore("punches").get([employeeId, batch.id, date, sessionKey]))));
  return openBatchSessions([...records, ...punches], batches, employeeId, date, sessionKey);
}

export function readPhotos(batch, date) {
  return transaction(["photos"], "readonly", tx =>
    tx.objectStore("photos").index("day").getAll([batch.projectId, batch.centerId, batch.id, date]));
}

export function saveSession(record, files) {
  const { projectId, centerId, batchId, employeeId, date, sessionKey, punchOut } = record;
  const batch = mockDb.batches.byId[batchId];
  if (!batch || batch.projectId !== projectId || batch.centerId !== centerId || !record.punchIn) {
    throw new Error("Choose a batch with a matching punch-in.");
  }
  if (punchOut && !files.length) throw new Error("Add session photos before punching out.");
  return transaction(["punches", "photos"], "readwrite", tx => {
    if (punchOut) {
      tx.objectStore("photos").add({ projectId, centerId, batchId, employeeId, date, sessionKey, time: punchOut.time, files });
      return tx.objectStore("punches").put(record);
    }
    return tx.objectStore("punches").add(record);
  });
}
