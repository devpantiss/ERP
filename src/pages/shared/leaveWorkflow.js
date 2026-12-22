import { mockDb } from "../../mock-db/index.js";
import { diffDays, getLeaveBalances as employeeBalances, selectLeaveRows } from "../../stores/selectors/hrSelectors.js";

export const LEAVE_STORAGE_KEY = "kovon-hre-leave-requests";

export const LEAVE_POLICIES = [
  { type: "Casual Leave", quota: 12 },
  { type: "Medical Leave", quota: 24 },
  { type: "Emergency Leave", quota: 12 },
];

export const ROLE_LABEL = {
  mobilizer: "Mobilizer",
  trainer: "Trainer",
  "placement-officer": "Placement Officer",
};

export const INITIAL_LEAVES = [
  {
    id: "LV-001",
    role: "mobilizer",
    employee: "Ananya Das",
    type: "Casual Leave",
    from: "2026-05-20",
    to: "2026-05-21",
    days: 2,
    reason: "Family function",
    status: "Pending Admin Review",
    appliedOn: "2026-05-12",
    approver: "Admin Office",
    adminDecision: "",
    superAdminDecision: "",
    decisionNote: "",
  },
  {
    id: "LV-002",
    role: "trainer",
    employee: "Rakesh Pradhan",
    type: "Medical Leave",
    from: "2026-04-08",
    to: "2026-04-08",
    days: 1,
    reason: "Fever and clinic visit",
    status: "Approved",
    appliedOn: "2026-04-07",
    approver: "Super Admin",
    adminDecision: "Approved by Admin after medical note verification.",
    superAdminDecision: "Final approval by Super Admin.",
    decisionNote: "Approved after dual approval.",
  },
  {
    id: "LV-003",
    role: "placement-officer",
    employee: "Meera Sahoo",
    type: "Emergency Leave",
    from: "2026-03-18",
    to: "2026-03-19",
    days: 2,
    reason: "Urgent personal work",
    status: "Rejected",
    appliedOn: "2026-03-14",
    approver: "Super Admin",
    adminDecision: "Approved by Admin with coverage note.",
    superAdminDecision: "Rejected by Super Admin due to placement drive coverage conflict.",
    decisionNote: "Rejected at final approval.",
  },
  {
    id: "LV-004",
    role: "trainer",
    employee: "Priya Mohanty",
    type: "Casual Leave",
    from: "2026-05-28",
    to: "2026-05-29",
    days: 2,
    reason: "Family medical appointment",
    status: "Pending Super Admin Review",
    appliedOn: "2026-05-22",
    approver: "Admin Office",
    adminDecision: "Approved by Admin and forwarded for Super Admin final approval.",
    superAdminDecision: "",
    decisionNote: "Waiting for Super Admin final approval.",
  },
];

export function readStoredLeaves() {
  try {
    const stored = JSON.parse(globalThis.localStorage?.getItem(LEAVE_STORAGE_KEY) || "null");
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export const readLeaveRequests = () => {
  const stored = readStoredLeaves();
  const savedById = new Map(stored.map((request) => [request.id, request]));
  const legacy = [...stored, ...INITIAL_LEAVES.filter((request) => !savedById.has(request.id))];
  const byId = mockDb.leaveRequests.byId;
  return [...legacy.filter((request) => !byId[request.id]), ...selectLeaveRows(Object.values(byId)).map((request) => {
    const employee = mockDb.employees.byId[request.employeeId];
    const projectId = request.projectId || employee?.projectIds?.[0];
    const saved = savedById.get(request.id);
    return { ...request, ...saved, employeeId: request.employeeId,
      status: request.status === "Approved" ? request.status : saved?.status ?? request.status,
      role: request.role.toLowerCase().replaceAll(" ", "-"), projectId, project: mockDb.projects.byId[projectId]?.name };
  })];
};

const statuses = { "Pending Admin Review": "SUBMITTED", "Pending Super Admin Review": "ADMIN_APPROVED", Approved: "APPROVED", Rejected: "REJECTED" };

// Employee screens use raw mock records. Approvers persist display rows across reloads.
export function syncLeaveRecords(requests) {
  const table = mockDb.leaveRequests;
  for (const request of requests) {
    const { id, employeeId, type, fromDate, toDate, reason, appliedOn, approverEmployeeId,
      adminDecision, superAdminDecision, adminRejectionReason, superAdminRejectionReason, decisionNote } = request;
    if (!employeeId || !fromDate || !toDate || !statuses[request.status]) continue;
    const original = table.byId[id];
    if (original && (original.employeeId !== employeeId || original.status === "APPROVED")) continue;
    if (!original) table.allIds.push(id);
    table.byId[id] = {
      ...original, id, employeeId, type, fromDate, toDate, reason, appliedOn, approverEmployeeId,
      adminDecision, superAdminDecision, adminRejectionReason, superAdminRejectionReason, decisionNote,
      status: original?.status === "UNDER_REVIEW" && request.status === "Pending Admin Review" && !request.resubmittedAt
        ? original.status : statuses[request.status],
      resubmittedAt: request.resubmittedAt,
    };
  }
}

export const writeLeaveRequests = (requests) => {
  globalThis.localStorage?.setItem(LEAVE_STORAGE_KEY, JSON.stringify(requests));
  syncLeaveRecords(requests);
};

export function reviseLeave(id, employeeId, { type, from, to, reason }) {
  const requests = readLeaveRequests();
  const request = requests.find((row) => row.id === id && row.employeeId === employeeId);
  if (!request || request.status === "Approved" || mockDb.leaveRequests.byId[id]?.status === "APPROVED") {
    throw new Error("This leave request can no longer be edited. Refresh to see its current status.");
  }
  const days = diffDays(from, to);
  const balance = employeeBalances(requests.filter((row) => row.id !== id), employeeId)
    .find((item) => item.type === type);
  if (!days || !reason.trim() || !balance || days > balance.left) {
    throw new Error("Check the dates, reason and available leave balance.");
  }
  const revised = {
    ...request, type, from, to, fromDate: from, toDate: to, days, reason: reason.trim(),
    status: "Pending Admin Review", resubmittedAt: new Date().toISOString(), adminDecision: "", superAdminDecision: "",
    adminRejectionReason: "", superAdminRejectionReason: "", decisionNote: "",
  };
  writeLeaveRequests(requests.map((row) => row.id === id ? revised : row));
  return mockDb.leaveRequests.byId[id];
}

export const getRoleFromPath = (pathname) => pathname.split("/")[1];

export const getLeaveBalances = (requests, role) =>
  LEAVE_POLICIES.map((policy) => {
    const roleLeaves = requests.filter((leave) => leave.role === role && leave.type === policy.type);
    const used = roleLeaves
      .filter((leave) => leave.status === "Approved")
      .reduce((sum, leave) => sum + leave.days, 0);
    const pending = roleLeaves
      .filter((leave) => leave.status === "Pending Admin Review" || leave.status === "Pending Super Admin Review")
      .reduce((sum, leave) => sum + leave.days, 0);

    return {
      ...policy,
      used,
      pending,
      left: Math.max(policy.quota - used - pending, 0),
    };
  });

export const nextLeaveId = (requests) =>
  `LV-${String(requests.length + 1).padStart(3, "0")}`;
