const pending = ["PENDING", "SUBMITTED", "UNDER_REVIEW"];
const finalReview = ["ADMIN_APPROVED", "PENDING_SUPER_ADMIN_REVIEW"];
const inactive = ["CLOSED", "CANCELLED", "COMPLETED"];
const centerRoles = [
  ["ROL-0008", "Center Incharge", "incharge"],
  ["ROL-0003", "Trainer", "trainers"],
  ["ROL-0004", "Mobilizer", "mobilizers"],
  ["ROL-0005", "Placement Officer", "placement"],
];

const queues = {
  project: [
    ["candidates", "Candidate enrollment", "candidate-approvals", [...pending, "ENROLLED", "MOBILIZED"]],
    ["exposureVisits", "Exposure visit", "exposure-visit-approvals", [...pending, "PLANNED"]],
    ["placementDrives", "Placement drive", "placement-drive-approvals", pending],
    ["leaveRequests", "Leave request", "approvals/leave", pending],
    ["tourRequests", "Tour request", "approvals/tour", pending],
    ["salaries", "Salary", "approvals/salary", pending],
    ["reimbursements", "Reimbursement", "approvals/reimbursements", pending],
  ],
  vertical: [
    ["leaveRequests", "Leave request", "approvals/leave", finalReview],
    ["tourRequests", "Tour request", "approvals/tour", finalReview],
    ["salaries", "Salary", "approvals/salary", [...finalReview, "APPROVED"]],
    ["reimbursements", "Reimbursement", "approvals/reimbursements", finalReview],
    ["invoices", "Invoice", "approvals/invoices", pending],
    ["procurements", "Procurement request", "procurement", pending],
  ],
};

export function buildProjectAlerts({ db, projects, centers, level, closures = {}, teams = {}, trancheInvoices = {}, leaveRequests = [], operations = [] }) {
  if (!queues[level]) return [];
  const rows = (entity) => Object.values(db[entity]?.byId || {});
  const alerts = [];
  for (const project of projects) {
    if (project.status?.toUpperCase() === "CANCELLED") continue;
    const projectId = project.id;
    const projectCenters = centers.filter((center) => center.projectId === projectId);
    const projectPath = level === "vertical" ? "/super-admin/project-details" : "/project-head/project-details";
    const details = `${projectPath}?projectId=${encodeURIComponent(projectId)}`;
    const add = (id, category, title, detail, href, centerId) => alerts.push({
      id, category, title, detail, href, centerId, projectId,
      severity: category === "Approval" ? "Pending approval" : "Action required",
    });

    for (const [entity, label, route, statuses] of queues[level]) {
      const source = entity === "leaveRequests" && leaveRequests.length ? leaveRequests : rows(entity);
      const records = source.filter((row) => {
        const enrollment = entity === "candidates" ? rows("enrollments").find((item) => item.candidateId === row.id) : null;
        const employee = db.employees.byId[row.employeeId || row.mobilizerEmployeeId];
        const centerId = row.centerId || enrollment?.centerId || employee?.centerIds?.[0];
        const ownerProjectId = row.projectId || enrollment?.projectId || db.centers.byId[centerId]?.projectId || employee?.projectIds?.[0];
        const status = { "Pending Admin Review": "SUBMITTED", "Pending Super Admin Review": "ADMIN_APPROVED" }[row.status] || row.status;
        return ownerProjectId === projectId && statuses.includes(status?.toUpperCase());
      });
      if (records.length) add(`approval-${entity}-${projectId}`, "Approval", `${label} approval`,
        `${records.length} awaiting review · ${project.name}`,
        `${level === "vertical" ? "/super-admin" : "/admin"}/${route}`);
    }
    const pendingOperations = operations.filter((row) => row.projectId === projectId &&
      (level === "vertical" ? row.status === "Approved" && !row.superStatus : ["Pending", "Reviewed"].includes(row.status)));
    if (pendingOperations.length) add(`approval-operations-${projectId}`, "Approval", "Operations approval",
      `${pendingOperations.length} awaiting review · ${project.name}`, `${level === "vertical" ? "/super-admin" : "/admin"}/approvals/operations`);
    if (level === "vertical") {
      const pendingTranches = Object.values(trancheInvoices).filter((row) => row.projectId === projectId && row.leadRaisedAt && !row.financeSubmittedAt);
      if (pendingTranches.length) add(`approval-tranche-${projectId}`, "Approval", "Tranche invoice handoff",
        `${pendingTranches.length} awaiting Vertical Head review · ${project.name}`, `/super-admin/tranche-invoices?projectId=${encodeURIComponent(projectId)}`);
    }
    if (level === "vertical" && project.status?.toUpperCase() !== "CLOSED" && closures[projectId]?.status === "REQUESTED") {
      add(`closure-${projectId}`, "Approval", "Project closure approval", project.name, `${details}#project-closure`);
    }
    if (level === "project" && closures[projectId]?.status === "RETURNED") {
      add(`closure-returned-${projectId}`, "Approval", "Project closure returned", project.name, `${details}#project-closure`);
    }
    if (inactive.includes(project.status?.toUpperCase())) continue;

    const staff = rows("employees").filter((person) =>
      person.projectIds?.includes(projectId) && !["INACTIVE", "EXITED"].includes(person.status?.toUpperCase()));
    if (!staff.some((person) => person.id === project.projectHeadEmployeeId)) {
      add(`staff-head-${projectId}`, "Staffing", "Project Head unassigned", project.name,
        level === "vertical" ? "/super-admin/project-assignment" : details);
    }
    if (!projectCenters.length) add(`staff-centers-${projectId}`, "Staffing", "No delivery center assigned",
      `${project.name} has no center for staff assignments.`, "/admin/center-management");
    for (const center of projectCenters) {
      const saved = teams[center.id];
      const assigned = (person, lane) => saved ? saved[lane]?.includes(person.id) : person.centerIds?.includes(center.id);
      const missing = centerRoles.filter(([role, , lane]) =>
        !staff.some((person) => person.roleIds?.includes(role) && assigned(person, lane))).map(([, label]) => label);
      if (missing.length) add(`staff-${center.id}`, "Staffing", "Center team incomplete",
        `${center.name} needs ${missing.join(", ")}.`,
        level === "vertical" ? "/super-admin/project-assignment" : `/project-head/team-setup?centerId=${encodeURIComponent(center.id)}`, center.id);
    }
    const unstaffedBatches = rows("batches").filter((batch) => batch.projectId === projectId &&
      !inactive.includes(batch.status?.toUpperCase()) && !staff.some((person) => person.id === batch.trainerEmployeeId && person.roleIds?.includes("ROL-0003")));
    if (unstaffedBatches.length) add(`staff-batches-${projectId}`, "Staffing", "Batches need trainers",
      unstaffedBatches.map((batch) => batch.code || batch.id).join(", "),
      level === "vertical" ? "/super-admin/trainer-assignment" : details);
  }
  return alerts;
}

export const ALERT_RESOLUTION_EVENT = "skillaxis-alert-resolution";

export function readAlertActivity(userId, storage = globalThis.localStorage) {
  try { return JSON.parse(storage.getItem(`skillaxis:alert-resolutions:${userId}`) || "{}") || {}; }
  catch { return {}; }
}

export function readAlertResolutions(userId, storage = globalThis.localStorage) {
  return Object.fromEntries(Object.entries(readAlertActivity(userId, storage)).filter(([, item]) => item.action !== "Reopened"));
}

export function changeAlertResolution(userId, alert, note, storage = globalThis.localStorage) {
  if (alert.href) throw new Error("Complete the linked workflow to clear this alert.");
  const key = alert.resolutionKey || alert.id;
  const records = readAlertActivity(userId, storage);
  const previous = records[key];
  const isResolved = Boolean(previous && previous.action !== "Reopened");
  const reopening = note === null;
  if (isResolved !== reopening) throw new Error("This alert changed. Open its details again to continue.");
  const reason = reopening ? "" : note.trim();
  if (!reopening && !reason) throw new Error("Enter a resolution note.");
  const entry = { action: reopening ? "Reopened" : "Resolved", note: reason, actorId: userId, at: new Date().toISOString() };
  const history = previous?.history || (previous ? [{ ...previous, action: "Resolved" }] : []);
  records[key] = { ...entry, history: [...history, entry] };
  storage.setItem(`skillaxis:alert-resolutions:${userId}`, JSON.stringify(records));
  globalThis.window?.dispatchEvent(new Event(ALERT_RESOLUTION_EVENT));
}
