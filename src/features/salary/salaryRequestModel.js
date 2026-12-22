import { getRoleScopes, mockDb } from "../../mock-db/index.js";
import { indiaToday } from "../project-finance/projectFinanceModel.js";

export const stages = {
  project: "Awaiting Project Head",
  final: "Awaiting Super Admin",
  approved: "Approved by Super Admin",
  returned: "Returned to employee",
};

export function monthEnd(month) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return null;
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10);
}

export function requestBlock(user, projectId, month, today = indiaToday()) {
  const scope = getRoleScopes(user, mockDb);
  const employee = mockDb.employees.byId[scope.employeeId];
  const project = mockDb.projects.byId[projectId];
  if (!employee || !scope.projectIds.includes(projectId) || !project?.projectHeadEmployeeId)
    return "A project with an assigned Project Head is required.";
  if (project.projectHeadEmployeeId === employee.id) return "You cannot approve your own salary. A different Project Head is required.";
  const end = monthEnd(month);
  if (!end || month > today.slice(0, 7)) return "Choose a current or past month.";
  if (end < employee.joinedOn || end < project.startDate || month > project.endDate?.slice(0, 7))
    return "Select a month during your employment and project dates.";
  if (end > today) return `Requests open on ${new Date(end + "T12:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}.`;
  const payroll = Object.values(mockDb.salaries.byId).find(row =>
    row.employeeId === employee.id && row.month === month && row.status !== "REJECTED");
  if (payroll) return payroll.status === "PAID" ? "Salary already paid for this month." : "This month is already in payroll.";
  return "";
}

export function canReview(request, user, stage) {
  const scope = getRoleScopes(user, mockDb);
  const project = mockDb.projects.byId[request.projectId];
  if (!project || !scope.employeeId || scope.employeeId === request.employeeId) return false;
  if (stage === "project") return scope.roleCodes.includes("PROJECT_HEAD") &&
    scope.projectIds.includes(project.id) && project.projectHeadEmployeeId === scope.employeeId;
  return stage === "final" && scope.roleCodes.includes("SUPER_ADMIN") &&
    scope.schoolIds.includes(project.schoolId) && !!request.headId && request.headId !== scope.employeeId;
}

export function transition(previous, action, user, today = indiaToday()) {
  const at = new Date().toISOString();
  const employeeId = user.employeeId;
  const note = action.note?.trim() || "";
  if (note.length > 500) throw new Error("Use up to 500 characters.");
  const event = { at, employeeId, note, type: action.type };
  const history = [...(previous?.history || []), event];
  if (action.type === "submit") {
    const { month, projectId } = action;
    if (previous && (previous.stage !== "returned" || previous.employeeId !== employeeId ||
      previous.month !== month || previous.projectId !== projectId)) throw new Error("This month already has a salary request.");
    const reason = requestBlock(user, projectId, month, today);
    if (reason) throw new Error(reason);
    return { employeeId, projectId, month, history, stage: "project", submittedAt: at };
  }
  if (!previous || previous.stage !== action.stage || !canReview(previous, user, action.stage))
    throw new Error("You cannot review this request at its current stage.");
  if (action.type === "return") {
    if (!note) throw new Error("Add a reason for returning the request.");
    return { ...previous, stage: "returned", history };
  }
  if (action.type !== "approve") throw new Error("Unknown decision.");
  return previous.stage === "project"
    ? { ...previous, stage: "final", headId: employeeId, history }
    : { ...previous, stage: "approved", history };
}
