import { MOBILIZER_APPROVALS, PLACEMENT_APPROVALS, TRAINER_APPROVALS } from "../Admin/adminPortalData.js";

const storageKey = "skillaxis:operations-approvals";
const aliases = { "PMKVY 4.0": "PRJ-0001", "CSR - Tata Steel": "PRJ-0002", DDUGKY: "PRJ-0003" };

export function operationApprovalRows() {
  let saved = {};
  try { saved = JSON.parse(globalThis.localStorage?.getItem(storageKey) || "{}") || {}; }
  catch { /* Use the initial queue. */ }
  return [
    ...TRAINER_APPROVALS.map((row) => ({ ...row, role: "trainer", person: row.trainer })),
    ...MOBILIZER_APPROVALS.map((row) => ({ ...row, role: "mobilizer", person: row.mobilizer })),
    ...PLACEMENT_APPROVALS.map((row) => ({ ...row, role: "placement", person: row.officer })),
  ].map((row) => ({ ...row, ...saved[row.id], projectId: aliases[row.project] }));
}

export function updateOperationApproval(id, patch) {
  const rows = operationApprovalRows();
  const decisions = Object.fromEntries(rows.map(({ id: rowId, status, superStatus, superAdminDecidedOn }) => [
    rowId, { status, superStatus, superAdminDecidedOn },
  ]));
  decisions[id] = { ...decisions[id], ...patch };
  localStorage.setItem(storageKey, JSON.stringify(decisions));
}
