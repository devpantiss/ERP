import { buildEmployeeMonthReport } from "./employeeReportModel.js";
import { demoPerformanceProfile } from "./demoPerformance.js";

const format = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export function goalProgress({ actual, label, target, achievement }, current) {
  const percentage = label.endsWith("(%)");
  const value = n => format.format(n) + (percentage ? "%" : "");
  const difference = actual - target;
  const amount = format.format(Math.abs(difference)) + (percentage ? " percentage points" : "");
  const reached = achievement !== null && actual >= target;
  const hint = achievement === null ? "No measurement yet"
    : difference === 0 ? "Target reached"
    : reached ? `${amount} above target`
    : current ? `${amount} to go` : `${amount} below target`;
  return {
    label, reached, hint, achievement, gap: target - actual, target: value(target),
    actual: achievement === null ? "—" : value(actual),
  };
}

export function performanceMonth(report, sample) {
  return {
    sample, present: report.present, recordedDays: report.recordedDays,
    assigned: report.targets.filter(item => item.target > 0 && Number.isFinite(item.target)),
  };
}

export function monthlyGoals(db, employee, month, options, sample = demoPerformanceProfile(db, employee, employee.projectIds || [], options)) {
  const { center } = options;
  const projectIds = center && !sample ? [center.projectId] : employee.projectIds || [];
  let source = sample?.options || options;
  if (center && !sample) {
    const onlyCenter = !Object.values(db.centers.byId).some(item => item.projectId === center.projectId && item.id !== center.id);
    const targets = (source.targets || []).filter(target => target.centerId ? target.centerId === center.id : onlyCenter);
    source = { ...source, targets };
  }
  const report = buildEmployeeMonthReport(sample?.db || db, sample?.employee || employee, month,
    projectIds, source);
  const performance = performanceMonth(report, Boolean(sample));
  const { assigned } = performance;
  const current = month === options.today.slice(0, 7);
  const goals = assigned.map(item => ({
    ...goalProgress(item, current),
    project: db.projects.byId[item.projectId || projectIds[0]]?.name,
  }));
  return {
    ...performance, goals,
    assigned: assigned.map((item, i) => ({ ...item, project: goals[i].project })),
    score: goals.some(goal => goal.achievement === null) ? null : report.targetRate,
    met: goals.filter(goal => goal.reached).length,
  };
}

// Trainer punches use local clock strings. Only completed sessions contribute to hours.
function seconds(time) {
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?$/i.exec(time?.trim());
  if (!match) return null;
  const [, hour, minutes, secs = "0", period] = match;
  const h = period ? Number(hour) % 12 + (period.toLowerCase() === "pm" ? 12 : 0) : Number(hour);
  return h * 3600 + Number(minutes) * 60 + Number(secs);
}

export function completedTraining(records, employeeId, month) {
  const byId = {};
  for (const record of records) {
    const { date, batchId, sessionKey, projectId, centerId } = record;
    if (record.employeeId !== employeeId || !date.startsWith(month + "-")) continue;
    const start = seconds(record.punchIn?.time);
    const end = seconds(record.punchOut?.time);
    if (start === null || end === null || end <= start) continue;
    const id = [batchId, date, sessionKey].join(":");
    byId[id] = { id, date, employeeId, projectId, centerId, status: "COMPLETED", hours: (end - start) / 3600 };
  }
  return { byId };
}

const actions = {
  "Training Hours": ["Log", "training hour", "/trainer/teaching-management", "Manage classes"],
  "Exposure Visits": ["Complete", "exposure visit", "/trainer/exposure-visits", "View visits"],
  "Enrolled": ["Enroll", "candidate", "/mobilizer/student-enrollment", "Enroll candidates"],
  "Community Drives": ["Complete", "community drive", "/mobilizer/community-engagement", "View outreach"],
  "Placed Candidates": ["Place", "candidate", "/placement-officer/placements-list", "View candidates"],
  "Placement Drives Conducted": ["Run", "placement drive", "/placement-officer/placement-drives", "View drives"],
  "Completed Batches": ["Complete", "batch", "/center-incharge/project-details", "View batches"],
  "Center Attendance (%)": ["Raise", "", "/center-incharge/project-details", "View centers"],
  "Client Visits Completed": ["Complete", "client visit", "/project-head/client-visits", "View visits"],
  "Reports Submitted": ["Submit", "report", "/project-head/report-submissions", "View reports"],
  "QC Audits Closed": ["Close", "audit", "/project-head/qc-audits", "View audits"],
  "Tranche Invoices Raised": ["Raise", "invoice", "/project-head/tranche-invoices", "View invoices"],
};

export const percent = n => (n < 100 && n > 99.9 ? "99.9" : Number(n.toFixed(1))) + "%";

export function nextStep(goals, score) {
  if (!goals.length) return null;
  if (goals.every(goal => goal.reached)) return { text: "You earned the full monthly score. Every target is complete." };
  const goal = goals.filter(item => !item.reached).sort((a, b) => (b.achievement ?? -1) - (a.achievement ?? -1))[0];
  const [verb, unit, to, link] = actions[goal.label] || [];
  if (goal.achievement === null) {
    const metric = goal.label.replace(" (%)", "").toLowerCase();
    return { text: `Your monthly score will appear when all results are available. Check your ${metric} records.`, to, link };
  }
  const count = goal.label === "Training Hours" ? Math.ceil(Number((goal.gap * 100).toFixed(6))) / 100 : Math.ceil(goal.gap);
  const action = !verb ? `Meet your ${goal.label} target` : !unit ? `Reach ${goal.target} center attendance`
    : `${verb} ${format.format(count)} more ${unit}${count === 1 ? "" : unit === "batch" ? "es" : "s"}`;
  const projected = score === null ? null : Math.min(100, score + (100 - goal.achievement) / goals.length);
  const benefit = projected === null || percent(projected) === percent(score) ? "complete this monthly target"
    : `raise your monthly score from ${percent(score)} to ${percent(projected)}`;
  return { text: `${action} to ${benefit}.`, to, link };
}
