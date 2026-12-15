import { MOBILIZER_APPROVALS, PLACEMENT_APPROVALS, TRAINER_APPROVALS } from "../Admin/adminPortalData.js";

const storageKey = "skillaxis:operations-approvals";
const aliases = { "PMKVY 4.0": "PRJ-0001", "CSR - Tata Steel": "PRJ-0002", DDUGKY: "PRJ-0003" };

function demoApprovals(role, examples, personField) {
  return Object.entries(aliases).flatMap(([project, id]) => {
    const center = examples.find((row) => row.project === project)?.center;
    return examples.slice(0, 5).map((row, index) => ({
      ...row, id: `DEMO-${id}-${role}-${index}`, status: "Approved", project, center,
      role, person: row[personField], submittedOn: `2026-05-${10 + index}`,
    }));
  });
}

export function operationApprovalRows() {
  let saved = {};
  try { saved = JSON.parse(globalThis.localStorage?.getItem(storageKey) || "{}") || {}; }
  catch { /* Use the initial queue. */ }
  return [
    ...demoApprovals("trainer", TRAINER_APPROVALS, "trainer"),
    ...demoApprovals("mobilizer", MOBILIZER_APPROVALS, "mobilizer"),
    ...demoApprovals("placement", PLACEMENT_APPROVALS, "officer"),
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
