import { getRoleScopes, mockDb } from "../../mock-db/index.js";
import { batchEnrollments } from "../../utils/certificationDocuments.js";

const enrolled = new Set(["APPROVED", "IN_TRAINING", "ASSESSED", "CERTIFIED", "PLACED", "COMPLETED"]);

export function accessibleBatches(user, db = mockDb) {
  if (!user) return [];
  const scope = getRoleScopes(user, db);
  const admin = scope.roleCodes.includes("SUPER_ADMIN");
  const incharge = scope.roleCodes.includes("CENTER_INCHARGE");
  return Object.values(db.batches.byId).filter(batch =>
    ((admin && scope.schoolIds.includes(db.projects.byId[batch.projectId]?.schoolId)) ||
      (incharge && scope.projectIds.includes(batch.projectId) && scope.centerIds.includes(batch.centerId))) &&
    db.centers.byId[batch.centerId]?.projectId === batch.projectId);
}

export function enrolledStudents(user, batchId, db = mockDb) {
  if (!accessibleBatches(user, db).some(batch => batch.id === batchId)) return [];
  return batchStudents(batchId, db);
}

export function batchStudents(batchId, db = mockDb) {
  return batchEnrollments(batchId, db).filter(row => enrolled.has(row.status)).map(row => {
    const candidate = db.candidates.byId[row.candidateId];
    return {
      id: 'erp-' + (row.accessKey || row.id),
      code: candidate.id,
      name: [candidate.firstName, candidate.lastName].filter(Boolean).join(' ') || candidate.name,
      phone: candidate.phone || '',
      date: row.enrolledOn,
    };
  });
}

export function smsDraft(phone, loginId, origin) {
  const number = phone.replace(/[\s()-]/g, "");
  if (!/^\+?\d{7,15}$/.test(number) || !loginId) return null;
  const message = `SkillAxis LMS: choose Student at ${origin}/lms-login. Your student ID is ${loginId}. Obtain your password separately from your training administrator.`;
  return `sms:${number}?body=${encodeURIComponent(message)}`;
}
