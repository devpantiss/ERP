const storageKey = (clientId) => `skillaxis:client-visit-schedules:${clientId}`;

export function readClientVisitSchedules(clientId, storage = globalThis.localStorage) {
  const stored = storage.getItem(storageKey(clientId));
  if (stored === null) return [];
  const visits = JSON.parse(stored);
  if (!Array.isArray(visits)) throw new Error("Saved schedules could not be read.");
  return visits;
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
      item?.projectId === project.id && item.centerId === centerId && item.date === date && item.time === time && item.status === "Scheduled");
    if (existing) return existing;
    storage.setItem(storageKey(clientId), JSON.stringify([...visits, visit]));
  } catch {
    throw new Error("The schedule could not be saved in this browser. Try again.");
  }
  return visit;
}
