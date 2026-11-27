import test from "node:test";
import assert from "node:assert/strict";
import { ROLE_NAVIGATION, getMobileNavigation } from "./roleNavigation.js";

const originalPaths = {
  "trainer": [
    "/trainer/central-openings",
    "/trainer/dashboard",
    "/trainer/teaching-management",
    "/trainer/exposure-visits",
    "/trainer/testimonials",
    "/trainer/hr/leave",
    "/trainer/hr/salary",
    "/trainer/hr/reimbursement",
    "/trainer/grievance",
    "/trainer/profile"
  ],
  "mobilizer": [
    "/mobilizer/central-openings",
    "/mobilizer/dashboard",
    "/mobilizer/community-engagement",
    "/mobilizer/student-enrollment",
    "/mobilizer/hr/attendance",
    "/mobilizer/hr/leave",
    "/mobilizer/hr/tour",
    "/mobilizer/hr/salary",
    "/mobilizer/hr/reimbursement",
    "/mobilizer/grievance",
    "/mobilizer/profile"
  ],
  "placement": [
    "/placement-officer/central-openings",
    "/placement-officer/dashboard",
    "/placement-officer/company-database",
    "/placement-officer/job-openings",
    "/placement-officer/placement-drives",
    "/placement-officer/placements-list",
    "/placement-officer/testimonials",
    "/placement-officer/hr/attendance",
    "/placement-officer/hr/leave",
    "/placement-officer/hr/tour",
    "/placement-officer/hr/salary",
    "/placement-officer/hr/reimbursement",
    "/placement-officer/grievance",
    "/placement-officer/profile"
  ],
  "project": [
    "/project-head/dashboard",
    "/admin/project-details-reports",
    "/admin/invoices",
    "/admin/fee-collection",
    "/admin/live-feed",
    "/admin/approvals/tour",
    "/admin/approvals/leave",
    "/admin/approvals/salary",
    "/admin/approvals/reimbursements",
    "/admin/approvals/operations",
    "/admin/employee-list",
    "/admin/hr/attendance",
    "/admin/hr/leave",
    "/admin/hr/salary",
    "/admin/hr/reimbursement",
    "/admin/testimonials",
    "/admin/profile",
    "/project-head/central-openings",
    "/project-head/procurement",
    "/project-head/alerts",
    "/project-head/tranche-invoices",
    "/project-head/client-visits",
    "/project-head/report-submissions",
    "/project-head/qc-audits",
    "/project-head/team-setup"
  ],
  "vertical": [
    "/super-admin/procurement",
    "/super-admin/project-lead-monitoring",
    "/super-admin/alerts",
    "/super-admin/project-details",
    "/super-admin/batch-certification",
    "/super-admin/live-feed",
    "/super-admin/approvals/tour",
    "/super-admin/approvals/leave",
    "/super-admin/approvals/salary",
    "/super-admin/approvals/invoices",
    "/super-admin/approvals/reimbursements",
    "/super-admin/approvals/operations",
    "/super-admin/grievance-tracker",
    "/super-admin/project-budgets",
    "/super-admin/finance-handoff",
    "/super-admin/module-content",
    "/super-admin/access-target",
    "/super-admin/user-management",
    "/super-admin/create-projects",
    "/super-admin/settings",
    "/super-admin/profile",
    "/super-admin/dashboard"
  ],
  "executive": [
    "/executive",
    "/executive/operations",
    "/executive/performance",
    "/executive/grants",
    "/executive/expenditure",
    "/executive/funding",
    "/executive/compliance",
    "/executive/audits",
    "/executive/risk",
    "/executive/roadmap",
    "/executive/strategy",
    "/executive/forecast",
    "/executive/credentials",
    "/executive/roles",
    "/executive/settings",
    "/executive/profile"
  ],
  "client": [
    "/client/dashboard",
    "/client/projects",
    "/client/reports",
    "/client/success-story",
    "/client/live-feed"
  ],
  "center": [
    "/center-incharge/central-openings",
    "/center-incharge/dashboard",
    "/center-incharge/alerts",
    "/center-incharge/team",
    "/center-incharge/project-details",
    "/center-incharge/ppe-upload",
    "/center-incharge/procurement",
    "/center-incharge/invoices",
    "/center-incharge/hr/attendance",
    "/center-incharge/hr/leave",
    "/center-incharge/hr/salary",
    "/center-incharge/hr/reimbursement",
    "/center-incharge/testimonials",
    "/center-incharge/profile"
  ]
};
const paths = (items) => items.flatMap((item) => item.children ? paths(item.children) : item.path ? [item.path] : []);

for (const [role, groups] of Object.entries(ROLE_NAVIGATION)) {
  test(`${role}: preserves every destination exactly once and starts with overview`, () => {
    const destinations = groups.flatMap((group) => paths(group.items));
    assert.deepEqual([...destinations].sort(), [...originalPaths[role]].sort());
    assert.equal(new Set(destinations).size, destinations.length);
    assert.match(destinations[0], /dashboard$|^\/executive$/);
    assert.ok(groups.every((group) => group.title && group.items.length));
  });
  test(`${role}: mobile and desktop expose the same destinations without dock duplicates`, () => {
    const dockItems = [groups[0].items[0]];
    const drawer = getMobileNavigation(role, dockItems);
    const mobilePaths = [...paths(dockItems), ...paths(drawer)];
    assert.deepEqual(mobilePaths.sort(), groups.flatMap((group) => paths(group.items)).sort());
    assert.equal(new Set(mobilePaths).size, mobilePaths.length);
    assert.ok(drawer.some((item) => item.heading));
  });
}
