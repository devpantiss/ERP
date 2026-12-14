export const eventTypes = [
  ["community", "Community engagement"],
  ["placement", "Placement drives"],
  ["exposure", "Exposure visits"],
  ["parents", "Parent–teacher meetings"],
  ["other", "Other events"],
];

export function clientEventRows(rows) {
  return rows
    .filter((row) => row.kind !== "community" || !/candidate verification/i.test(row.title || ""))
    .map(({ id, kind, title, centerId, batchId, date, status, location, participants, details }) => ({
      id, kind, centerId, batchId, date, status, participants, details,
      title: kind === "community" ? "Community engagement" : title,
      location: kind === "community" ? undefined : location,
    }));
}

export function summarizeRecordedEvents(rows) {
  let scheduled = 0;
  let completed = 0;
  const centerIds = new Set();
  for (const row of rows) {
    const status = row.status?.toUpperCase();
    if (status === "SCHEDULED") scheduled += 1;
    if (status === "COMPLETED") completed += 1;
    if (row.centerId) centerIds.add(row.centerId);
  }
  return { recorded: rows.length, scheduled, completed, centers: centerIds.size };
}

export function projectEventRows(db, projectId, centerIds, saved = []) {
  const rows = (entity) => Object.values(db[entity]?.byId || {});
  const company = (id) => db.companies.byId[id]?.name;
  const employee = (id) => {
    const person = db.employees.byId[id];
    return person && [person.firstName, person.lastName].filter(Boolean).join(" ");
  };
  const documents = (items) => Object.entries(items || {}).flatMap(([key, item]) => {
    const url = typeof item === "string" ? item : item?.url;
    if (!url) return [];
    return [{ key, url, label: item?.label || item?.name || key, name: item?.name || key, type: item?.type, uploadedOn: item?.uploadedOn }];
  });
  return [
    ...rows("tourRequests").filter((row) => /mobiliz[ae]|mobilis[ae]|camp|community|candidate verification/i.test(row.purpose || "")).map((row) => ({
      ...row, kind: "community", title: row.purpose, date: row.fromDate, owner: employee(row.employeeId),
      location: row.destination, documents: documents(row.docs || row.documents),
    })),
    ...rows("placementDrives").filter((row) => row.status !== "DRAFT").map((row) => ({
      ...row, kind: "placement", title: row.eventName || row.title || (company(row.companyId) ? `${company(row.companyId)} hiring drive` : "Placement drive"),
      date: row.scheduledOn, owner: employee(row.placementOfficerEmployeeId), location: row.driveLocation || row.location,
      details: row.candidateIds?.length ? `${row.candidateIds.length} candidates listed` : "",
      documents: documents(row.docs || row.documents || row.eventImages),
    })),
    ...rows("exposureVisits").map((row) => ({
      ...row, kind: "exposure", title: row.industry || company(row.companyId) || "Exposure visit",
      date: row.visitDate, owner: employee(row.trainerEmployeeId || db.batches.byId[row.batchId]?.trainerEmployeeId), location: row.location,
      documents: documents(row.docs || row.documents),
    })),
    ...saved,
  ].filter((row) => row.projectId === projectId && centerIds.includes(row.centerId))
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
}
