import { demoPerformanceProfile } from "../employee-performance/demoPerformance.js";
import { buildEmployeeMonthReport, validMonth } from "../employee-performance/employeeReportModel.js";

export const LEADERBOARD_ROLES = [
  { code: "CENTER_INCHARGE", label: "Center Incharge" },
  { code: "MOBILIZER", label: "Mobilizer" },
  { code: "TRAINER", label: "Trainer" },
  { code: "PLACEMENT_OFFICER", label: "Placement Officer" },
];
const PROJECT_LEAD_ROLE = { code: "PROJECT_HEAD", label: "Project Lead" };
const values = (db, table) => Object.values(db[table]?.byId || {});
function centerData(db, centerId) {
  if (!centerId) return db;
  const view = { ...db };
  for (const name of ["attendance", "enrollments", "batches", "tourRequests", "exposureVisits", "placementDrives", "trainingSessions"]) {
    if (!db[name]) continue;
    view[name] = { ...db[name], byId: Object.fromEntries(values(db, name).filter((record) => (record.centerId || db.batches?.byId[record.batchId]?.centerId) === centerId).map((record) => [record.id, record])) };
  }
  return view;
}
export function employeeTargetScore(db, employee, projectIds, { targets = [], invoices = {}, operations = [], operationsUnavailable = false, demoEvents = [], today, month = "", centerId = "" }) {
  const assignedCenters = (employee.centerIds || []).filter((id) => projectIds.includes(db.centers?.byId[id]?.projectId));
  const employeeTargets = targets.filter((target) =>
    target.empId === employee.id && validMonth(target.month) && target.month <= today.slice(0, 7)
    && (!month || target.month === month)
    && (target.projectId ? projectIds.includes(target.projectId) : employee.projectIds?.length === 1)
    && (!centerId || target.centerId === centerId || (!target.centerId && assignedCenters.length === 1 && assignedCenters[0] === centerId)));
  const months = [...new Set(employeeTargets.map((target) => target.month))];
  const assigned = months.flatMap((period) =>
    buildEmployeeMonthReport(db, employee, period, projectIds, { targets: employeeTargets, invoices, operations, operationsUnavailable, demoEvents, today }).targets
  ).filter((target) => target.target > 0);
  const measured = assigned.filter((target) => target.achievement !== null);
  const complete = assigned.length > 0 && assigned.length === measured.length;
  return {
    score: complete ? Number((measured.reduce((sum, target) => sum + Math.min(target.achievement, 100), 0) / measured.length).toFixed(1)) : null,
    assignedTargets: assigned.length,
    measuredTargets: measured.length,
    reason: complete ? "Complete measurements" : assigned.length ? "Incomplete target measurements" : centerId && assignedCenters.length > 1 ? "Center targets not allocated" : "No monthly targets",
  };
}

export function buildLeaderboard({ db, employees, projectIds, targets = [], invoices = {}, operations = [], operationsUnavailable = false, includeSamples = false, month = "", role = "", centerId = "", today }) {
  const availableRoles = role === PROJECT_LEAD_ROLE.code ? [PROJECT_LEAD_ROLE] : LEADERBOARD_ROLES;
  const view = centerData(db, centerId);
  const rows = [];
  for (const employee of employees) {
    if (["INACTIVE", "EXITED"].includes(employee.status)) continue;
    const roleCode = (employee.roleIds || []).map((id) => db.roles.byId[id]?.code).find((code) => availableRoles.some((item) => item.code === code));
    if (!roleCode || (role && role !== roleCode)) continue;
    const assignedProjects = (employee.projectIds || []).filter((id) => projectIds.includes(id));
    if (!assignedProjects.length || (centerId && !employee.centerIds?.includes(centerId))) continue;
    const assignedCenters = (employee.centerIds || []).filter((id) => assignedProjects.includes(db.centers?.byId[id]?.projectId));
    const sample = includeSamples && !centerId && demoPerformanceProfile(view, employee, assignedProjects, { targets, today });
    const scoreDb = sample ? sample.db : view;
    const scoreEmployee = sample ? sample.employee : employee;
    const options = sample ? sample.options : { targets, invoices, operations: centerId ? operations.filter((record) => record.centerId === centerId) : operations, operationsUnavailable, today, centerId };
    const cumulative = employeeTargetScore(scoreDb, scoreEmployee, assignedProjects, options);
    const period = month ? employeeTargetScore(scoreDb, scoreEmployee, assignedProjects, { ...options, month }) : cumulative;
    const markedDays = [...new Map(values(scoreDb, "attendance").filter((record) => record.subjectType === "EMPLOYEE" && record.subjectId === employee.id && assignedProjects.includes(record.projectId) && record.date <= today && (!month || record.date.startsWith(month)) && ["PRESENT", "LATE", "ABSENT"].includes(record.status)).map((record) => [record.date, record])).values()];
    const attendance = markedDays.length ? Number((markedDays.filter((record) => record.status !== "ABSENT").length / markedDays.length * 100).toFixed(1)) : null;
    rows.push({
      id: employee.id, name: [employee.firstName, employee.lastName].filter(Boolean).join(" "),
      roleCode, role: availableRoles.find((item) => item.code === roleCode).label,
      centerIds: assignedCenters, projectIds: assignedProjects,
      ...period, cumulativeScore: cumulative.score, sample: Boolean(sample),
      attendance, recordedDays: markedDays.length, rank: null,
    });
  }
  const scoreGroups = new Map();
  const scoreKey = (row) => `${row.sample}:${row.score}`;
  for (const row of rows.filter((item) => item.score !== null)) scoreGroups.set(scoreKey(row), [...(scoreGroups.get(scoreKey(row)) || []), row]);
  const comparableAttendance = new Set([...scoreGroups].filter(([, group]) => group.every((row) => row.recordedDays >= 3 && row.attendance !== null)).map(([score]) => score));
  const tieAttendance = (row) => comparableAttendance.has(scoreKey(row)) ? row.attendance : -1;
  rows.sort((left, right) => {
    if (left.sample !== right.sample) return Number(left.sample) - Number(right.sample);
    if (left.score === null && right.score === null) return left.name.localeCompare(right.name);
    if (left.score === null) return 1;
    if (right.score === null) return -1;
    return right.score - left.score || tieAttendance(right) - tieAttendance(left) || left.name.localeCompare(right.name);
  });
  for (const sample of [false, true]) {
    let previous = null;
    rows.filter((row) => row.sample === sample && row.score !== null).forEach((row, index) => {
      row.rank = previous && previous.score === row.score && tieAttendance(previous) === tieAttendance(row) ? previous.rank : index + 1;
      previous = row;
    });
  }
  return rows;
}
