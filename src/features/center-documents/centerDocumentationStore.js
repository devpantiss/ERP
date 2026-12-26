import { getRoleScopes, mockDb } from "../../mock-db/index.js";

export const startupDocuments = [
  ["procurement", "Procurement Plan"],
  ["hr", "HR Plan"],
  ["ddr", "DDR"],
  ["rollout", "Rollout Plan"],
];

export const PENDING_DOCUMENTATION = "PENDING_DOCUMENTATION";
export const documentationChannel = "skillaxis:center-documentation";

const fileTypes = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

export function documentationAccess(projectId, centerId, user, db = mockDb) {
  const project = db.projects.byId[projectId];
  const center = db.centers.byId[centerId];
  const scope = getRoleScopes(user, db);
  const inProject = project && center?.projectId === projectId;
  const lead = Boolean(inProject && scope.roleCodes.includes("PROJECT_HEAD") && scope.projectIds.includes(projectId));
  const admin = Boolean(inProject && scope.roleCodes.includes("SUPER_ADMIN") && scope.schoolIds.includes(project.schoolId));
  const editable = !["CLOSED", "CANCELLED", "COMPLETED"].includes(project?.status?.toUpperCase());
  return { read: lead || admin, submit: editable && lead, approve: editable && admin };
}

export function documentationFileType(file) {
  const extension = file?.name?.split(".").at(-1)?.toLowerCase();
  const type = Object.hasOwn(fileTypes, extension) ? fileTypes[extension] : null;
  if (!type || (file.type && file.type !== type && file.type !== "application/octet-stream")) {
    throw new Error("Choose a PDF, Word (.docx), or Excel (.xlsx) file.");
  }
  if (!file.size || file.size > 20 * 1024 * 1024) {
    throw new Error("Choose a non-empty file up to 20 MB.");
  }
  return type;
}

export function updateDocumentation(current, { centerId, kind, submission, expectedVersion, actorId, at, requiredCenterIds, pendingStartup }) {
  const docs = current.centers[centerId] || {};
  const previous = docs[kind];
  if ((previous?.version ?? null) !== expectedVersion) {
    throw new Error("This document changed. Review the latest version and try again.");
  }
  if (!submission && previous?.status !== "PENDING") {
    throw new Error("This document is no longer pending approval.");
  }

  const document = submission
    ? { ...submission, status: "PENDING", submittedBy: actorId, submittedAt: at }
    : { ...previous, status: "APPROVED", approvedBy: actorId, approvedAt: at };
  const centers = { ...current.centers, [centerId]: { ...docs, [kind]: document } };
  const ready = pendingStartup && requiredCenterIds.length > 0 && requiredCenterIds.every((id) =>
    startupDocuments.every(([key]) => centers[id]?.[key]?.status === "APPROVED"));
  return { ...current, centers, startedAt: current.startedAt || (ready ? at : null) };
}

function openDatabase() {
  if (!globalThis.indexedDB) throw new Error("Document storage is unavailable in this browser.");
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("skillaxis-center-documentation", 2);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("documents")) db.createObjectStore("documents", { keyPath: "projectId" });
      if (!db.objectStoreNames.contains("starts")) db.createObjectStore("starts", { keyPath: "projectId" });
      db.createObjectStore("batchDocuments", { keyPath: ["batchId", "studentId", "kind"] }).createIndex("batchId", "batchId");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function documentationTransaction(mode, stores, operation) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      let result;
      let failure;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(failure || tx.error || new Error("Document storage was interrupted."));
      operation(tx, (value) => { result = value; }, (error) => { failure = error; tx.abort(); });
    });
  } finally {
    db.close();
  }
}

export function watchDocumentation(listener) {
  if (typeof BroadcastChannel === "undefined") return () => {};
  const channel = new BroadcastChannel(documentationChannel);
  channel.onmessage = ({ data }) => listener(data);
  return () => channel.close();
}

export async function readDocumentation(projectId, centerId, user) {
  if (!documentationAccess(projectId, centerId, user).read) throw new Error("You cannot access this center’s documentation.");
  return documentationTransaction("readonly", ["documents"], (tx, done) => {
    const request = tx.objectStore("documents").get(projectId);
    request.onsuccess = () => done({
      documents: request.result?.centers[centerId] || {},
      startedAt: request.result?.startedAt || null,
    });
  });
}

export async function changeDocumentation({ projectId, centerId, kind, file, expectedVersion, user }) {
  const access = documentationAccess(projectId, centerId, user);
  if (!(file ? access.submit : access.approve)) throw new Error("This action is outside your role or project scope.");
  if (!startupDocuments.some(([key]) => key === kind)) throw new Error("Unknown document category.");
  const type = file ? documentationFileType(file) : null;
  const submission = file ? { name: file.name, type, file: new Blob([file], { type }), version: crypto.randomUUID() } : null;
  const at = new Date().toISOString();
  const requiredCenterIds = Object.values(mockDb.centers.byId).filter((center) => center.projectId === projectId).map((center) => center.id);
  const pendingStartup = mockDb.projects.byId[projectId].status === PENDING_DOCUMENTATION;
  const result = await documentationTransaction("readwrite", ["documents", "starts"], (tx, done, fail) => {
    const store = tx.objectStore("documents");
    const request = store.get(projectId);
    request.onsuccess = () => {
      try {
        const current = request.result || { projectId, centers: {} };
        const next = updateDocumentation(current, { centerId, kind, submission, expectedVersion, actorId: user.id, at, requiredCenterIds, pendingStartup });
        store.put(next);
        if (next.startedAt && !current.startedAt) tx.objectStore("starts").put({ projectId, startedAt: next.startedAt });
        done({ documents: next.centers[centerId], startedAt: next.startedAt });
      } catch (error) {
        fail(error);
      }
    };
  });
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel(documentationChannel);
    channel.postMessage(projectId);
    channel.close();
  }
  return result;
}

export async function applyDocumentationStart(projects) {
  if (!projects.some((project) => project.status === PENDING_DOCUMENTATION)) return projects;
  // shortcut: approval files and startup status share this browser’s database until a backend owns the workflow.
  const starts = await documentationTransaction("readonly", ["starts"], (tx, done) => {
    const request = tx.objectStore("starts").getAll();
    request.onsuccess = () => done(new Map(request.result.map(({ projectId, startedAt }) => [projectId, startedAt])));
  }).catch(() => new Map());
  return projects.map((project) => project.status === PENDING_DOCUMENTATION && starts.has(project.id)
    ? { ...project, status: "ACTIVE", startedAt: starts.get(project.id) }
    : project);
}
