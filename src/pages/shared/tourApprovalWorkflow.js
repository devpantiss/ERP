import { mockDb } from "../../mock-db/index.js";
import { createCrudService } from "../../services/mockApiClient.js";

const service = createCrudService("tourRequests");
const pending = ["SUBMITTED", "UNDER_REVIEW", "PENDING"];

export function tourApprovalRows(projects, finalReview = false) {
  return Object.values(mockDb.tourRequests.byId).filter((tour) =>
    projects.some(({ id }) => id === tour.projectId) &&
    (!finalReview || ["ADMIN_APPROVED", "APPROVED"].includes(tour.status) || tour.superAdminDecidedOn)
  ).map((tour) => {
    const employee = mockDb.employees.byId[tour.employeeId];
    const status = pending.includes(tour.status) ? "Pending" : tour.status === "ADMIN_APPROVED" ? finalReview ? "Pending Review" : "Approved" : tour.status === "APPROVED" ? "Approved" : "Rejected";
    return {
      ...tour, status,
      employee: employee ? `${employee.firstName} ${employee.lastName}` : "Employee",
      role: employee?.designation || "—",
      project: mockDb.projects.byId[tour.projectId]?.name,
      dates: [tour.fromDate, tour.toDate].filter(Boolean).join(" – "),
      estimate: Number(tour.estimatedAmount || tour.estimate || 0).toLocaleString("en-IN", { style: "currency", currency: "INR" }),
    };
  });
}

export async function decideTour(id, status, user, finalReview = false) {
  const decidedOn = new Date().toISOString().slice(0, 10);
  const actor = mockDb.employees.byId[user.employeeId];
  return service.update(id, {
    status: status === "Rejected" ? "REJECTED" : finalReview ? "APPROVED" : "ADMIN_APPROVED",
    ...(finalReview ? { superAdminDecidedOn: decidedOn } : {
      adminApprovedOn: status === "Approved" ? decidedOn : undefined,
      adminApprovedBy: status === "Approved" && actor ? `${actor.firstName} ${actor.lastName}` : undefined,
      adminDecidedOn: decidedOn,
    }),
  }, { currentUser: user });
}
