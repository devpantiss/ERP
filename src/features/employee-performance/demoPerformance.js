import { PROJECT_LEAD_METRICS, recentMonths } from "./employeeReportModel.js";

const metricsByRole = {
  PROJECT_HEAD: PROJECT_LEAD_METRICS.slice(0, 2),
  CENTER_INCHARGE: ["Center Attendance (%)", "Completed Batches"],
  TRAINER: ["Training Hours", "Exposure Visits"],
  MOBILIZER: ["Enrolled", "Community Drives"],
  PLACEMENT_OFFICER: ["Placed Candidates", "Placement Drives Conducted"],
};

const activities = {
  PROJECT_HEAD: [[5, "visit", "Client progress review"], [11, "report", "Monthly delivery report"], [17, "audit", "Center quality review"], [22, "invoice", "Tranche handoff"]],
  CENTER_INCHARGE: [[9, "batch", "Batch completion review"], [20, "batch", "Training records check"]],
  TRAINER: [[5, "training", "Practical training session"], [11, "training", "Workshop assessment"], [19, "exposure", "Workplace orientation"]],
  MOBILIZER: [[6, "enrollment", "Candidate enrollment"], [12, "enrollment", "Candidate orientation"], [19, "community", "Community outreach camp"]],
  PLACEMENT_OFFICER: [[7, "placement", "Employer interview drive"], [20, "placement", "Recruitment follow-up"]],
};

const records = (items) => ({ byId: Object.fromEntries(items.map((item) => [item.id, item])) });

export function demoPerformanceProfile(db, employee, projectIds, { targets = [], today }) {
  if ((!employee.demo && !/^EMP-00(0[1-9]|1[0-3])$/.test(employee.id))
    || !projectIds.length
    || projectIds.some((id) => !db.projects.byId[id]?.demo && !/^PRJ-000[123]$/.test(id))
    || targets.some((target) => target.empId === employee.id)) return null;

  const role = (employee.roleIds || []).map((id) => db.roles.byId[id]?.code).find((code) => activities[code]);
  if (!role) return null;

  const seed = Number(employee.id.slice(-2));
  const projectId = projectIds[0];
  const centerId = (employee.centerIds || []).find((id) => db.centers.byId[id]?.projectId === projectId);
  const currentMonth = today.slice(0, 7);
  const months = recentMonths(currentMonth, 13);
  const marks = [];
  const leaves = [];
  const salaries = [];
  const claims = [];
  const events = [];
  const reviews = [];
  const batches = [];
  const sampleTargets = [];
  for (const [index, month] of months.entries()) {
    const id = `sample-${employee.id}-${month}`;
    const scope = { projectId, centerId };
    const employeeScope = { ...scope, employeeId: employee.id };
    const lastDay = month === currentMonth ? Number(today.slice(-2))
      : new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate();
    const dateOf = (day) => `${month}-${String(Math.min(day, lastDay)).padStart(2, "0")}`;
    const workingDates = Array.from({ length: lastDay }, (_, i) => dateOf(i + 1))
      .filter((date) => new Date(`${date}T00:00:00Z`).getUTCDay() !== 0);
    const markedDays = workingDates.length;
    const absentDay = markedDays > 2 ? (seed + index) % markedDays : -1;
    for (const [i, date] of workingDates.entries()) {
      marks.push({ ...scope, id: `${id}-attendance-${i}`, date, subjectType: "EMPLOYEE", subjectId: employee.id, status: i === absentDay ? "ABSENT" : i === (absentDay + 3) % 16 ? "LATE" : "PRESENT", punchIn: i === absentDay ? null : { time: "09:00" }, punchOut: i === absentDay ? null : { time: "17:30" } });
      if (role === "CENTER_INCHARGE") marks.push({ ...scope, id: `${id}-candidate-${i}`, date, subjectType: "CANDIDATE", subjectId: `${id}-candidate`, status: i === absentDay ? "ABSENT" : "PRESENT" });
    }
    const work = activities[role];
    for (const [date, type, title] of [...work, ...[
      [2, "review", "Monthly work plan"], [8, "review", "Team progress review"], [14, "review", "Action follow-up"],
    ].slice(0, 5 - work.length)]) {
      events.push({ ...scope, id: `${id}-${date}`, date: dateOf(date), type, title, status: type === "report" ? "SUBMITTED" : "COMPLETED", complete: true, hours: 4 + (seed + index) % 4, placedIds: [`${id}-placement-${date}`] });
    }
    if (role === "CENTER_INCHARGE") batches.push({ ...scope, id: `${id}-batch`, completedOn: dateOf(21), status: "COMPLETED", code: "Sample batch" });
    leaves.push({ ...employeeScope, id: `${id}-leave`, fromDate: dateOf(25), toDate: dateOf(25), reason: "Personal leave", status: "APPROVED" });
    salaries.push({ ...employeeScope, id: `${id}-salary`, month, grossAmount: 26000 + seed * 1250, attendanceDays: markedDays - Number(absentDay >= 0), status: "PAID" });
    claims.push({ ...employeeScope, id: `${id}-claim`, submittedOn: dateOf(21), claimTitle: "Local travel", totalAmount: 650 + seed * 40, status: "APPROVED" });
    reviews.push({ date: dateOf(24), score: 83 + (seed + index) % 14, notes: "Completed planned work and recorded follow-up actions." });
    const targetCounts = { PROJECT_HEAD: [2 + seed % 3, 1], CENTER_INCHARGE: [95, 1], TRAINER: [12 + seed % 4, 1], MOBILIZER: [3, 1], PLACEMENT_OFFICER: [2 + seed % 2, 2] };
    const [t1, t2] = targetCounts[role];
    const [t1Label, t2Label] = metricsByRole[role];
    sampleTargets.push({ empId: employee.id, projectId, month, t1, t2, t1Label, t2Label });
  }

  return {
    db: { ...db, attendance: records(marks), batches: records(batches), leaveRequests: records(leaves), salaries: records(salaries), reimbursements: records(claims), enrollments: records([]), tourRequests: records([]), exposureVisits: records([]), placementDrives: records([]), trainingSessions: records([]) },
    employee: { ...employee, performanceReview: undefined, performanceReviews: reviews },
    options: { targets: sampleTargets, demoEvents: events, today },
  };
}
