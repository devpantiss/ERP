// Keep the minimum roster record across the demo's full-page staff sign-in.
const key = "skillaxis:session-enrollments";

function entries(storage) {
  try {
    const rows = JSON.parse(storage.getItem(key) || "[]");
    return Array.isArray(rows) ? rows : [];
  } catch { return []; }
}

export function rememberEnrollment(candidate, enrollment, storage = globalThis.sessionStorage) {
  if (!storage) return;
  const { id, firstName, lastName, phone, status, mobilizerEmployeeId } = candidate;
  const { batchId, projectId, centerId, enrolledOn, accessKey } = enrollment;
  storage.setItem(key, JSON.stringify([...entries(storage), {
    candidate: { id, firstName, lastName, phone, status, mobilizerEmployeeId },
    enrollment: { id: enrollment.id, candidateId: id, status: enrollment.status, batchId, projectId, centerId, enrolledOn, accessKey },
  }]));
}

export function restoreEnrollments(db, storage = globalThis.sessionStorage) {
  if (!storage) return;
  for (const { candidate, enrollment } of entries(storage)) {
    if (!candidate?.id || !enrollment?.id || enrollment.candidateId !== candidate.id ||
      !db.batches.byId[enrollment.batchId] || db.candidates.byId[candidate.id] || db.enrollments.byId[enrollment.id]) continue;
    db.candidates.byId[candidate.id] = candidate;
    db.candidates.allIds.push(candidate.id);
    db.enrollments.byId[enrollment.id] = enrollment;
    db.enrollments.allIds.push(enrollment.id);
  }
}
