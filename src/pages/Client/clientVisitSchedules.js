import { demoVisits } from "./demoVisits.js";

const storageKey = (clientId) => `skillaxis:client-visit-schedules:${clientId}`;

export function readClientVisitSchedules(clientId, storage = globalThis.localStorage) {
  const stored = storage.getItem(storageKey(clientId));
  const visits = JSON.parse(stored ?? "[]");
  if (!Array.isArray(visits)) throw new Error("Saved schedules could not be read.");
  const savedIds = new Set(visits.map((item) => item?.id));
  return [...visits, ...demoVisits(clientId).filter((item) => !savedIds.has(item.id))];
}

export function saveClientVisitSchedule({ clientId, projects, centerId, date, time, now = Date.now(), id = globalThis.crypto.randomUUID() }, storage = globalThis.localStorage) {
  const project = projects.find((item) => item.centers.some((center) => center.id === centerId));
  if (!project) throw new Error("Choose a center from one of your assigned projects.");

  const midnight = new Date(`${date}T00:00:00Z`);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(+midnight) && midnight.toISOString().slice(0, 10) === date;
  const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);
  if (!validDate || !validTime || Date.parse(`${date}T${time}:00+05:30`) <= now) {
    throw new Error("Choose a future visit date and time in IST.");
  }

  const visit = { id, projectId: project.id, centerId, date, time, status: "Scheduled", source: "client" };
  try {
    const visits = readClientVisitSchedules(clientId, storage);
    const existing = visits.find((item) =>
      !item?.demo && item?.projectId === project.id && item.centerId === centerId && item.date === date && item.time === time && item.status !== "Cancelled");
    if (existing) return existing;
    storage.setItem(storageKey(clientId), JSON.stringify([...visits, visit]));
  } catch {
    throw new Error("The schedule could not be saved in this browser. Try again.");
  }
  return visit;
}

export function assignedVisits(visits, projects) {
  return visits.filter((visit) => visit?.id && projects.some((project) =>
    project.id === visit.projectId && project.centers.some((center) => center.id === visit.centerId)));
}

export function readVisitRequests(accounts, projects, storage = globalThis.localStorage) {
  const visits = [], errors = [];
  for (const client of accounts) {
    const assigned = projects.filter((project) => client.projectIds
      ? client.projectIds.includes(project.id)
      : [project.fundingAgency, project.fundingAgencyName].includes(client.name));
    if (!assigned.length) continue;
    try {
      const requests = assignedVisits(readClientVisitSchedules(client.id, storage), assigned);
      for (const request of requests) {
        visits.push({ ...request, clientId: client.id, title: client.name, contact: client.contact });
      }
    } catch {
      errors.push(client.id);
    }
  }
  return { visits, errors };
}

export function updateVisit({ visit, projects, userId, superAdmin, status, photos = [] }, storage = globalThis.localStorage) {
  const key = visit.clientId ? storageKey(visit.clientId) : `pantiss:project-lead:${visit.ownerId}:visits`;
  const records = visit.clientId ? readClientVisitSchedules(visit.clientId, storage) : JSON.parse(storage.getItem(key) || "[]");
  const current = assignedVisits(records, projects).find((item) => item.id === visit.id);
  if (!current || current.centerId !== visit.centerId || current.projectId !== visit.projectId ||
      current.updatedAt !== visit.updatedAt || current.status !== visit.status) {
    throw new Error("Visit unavailable or changed. Reopen the latest visit and try again.");
  }
  const confirming = current.status === "Scheduled" && status === "Confirmed";
  const completing = current.status === "Confirmed" && status === "Completed";
  const addingPhotos = photos.length > 0 && status === current.status && ["Confirmed", "Completed"].includes(status);
  const allowed = superAdmin ? confirming && !photos.length : confirming || completing || addingPhotos;
  if (!allowed) {
    throw new Error("This visit update is not allowed.");
  }
  const updatedAt = new Date().toISOString();
  const next = { ...current, status, updatedAt, updatedBy: userId };
  if (confirming) Object.assign(next, { confirmedAt: updatedAt, confirmedBy: userId });
  if (photos.length) {
    next.photos = [...(current.photos || []), ...photos];
    if (next.photos.length > 6 || photos.some((photo) => !/^data:image\/jpeg;base64,/.test(photo))) {
      throw new Error("Choose up to six valid visit photos.");
    }
  }
  records[records.indexOf(current)] = next;
  try {
    storage.setItem(key, JSON.stringify(records));
  } catch {
    throw new Error("Browser storage is full. Try fewer photos or free space and retry.");
  }
  return next;
}
