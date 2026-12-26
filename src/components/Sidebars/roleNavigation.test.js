import test from "node:test";
import assert from "node:assert/strict";
import { CLIENT_DOCK_ITEMS, ROLE_NAVIGATION, getMobileNavigation } from "./roleNavigation.js";

const originalPaths = {
  "trainer": [
    "/trainer/central-openings",
    "/trainer/meetings",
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
    "/mobilizer/meetings",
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
    "/placement-officer/meetings",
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
    "/project-head/meetings",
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
    "/super-admin/employee-performance",
    "/super-admin/alerts",
    "/super-admin/project-details",
    "/super-admin/student-credentials",
    "/super-admin/client-visits",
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
    "/super-admin/meetings",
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
    "/client/meetings",
    "/client/dashboard",
    "/client/projects",
    "/client/events",
    "/client/gallery",
    "/client/reports",
    "/client/visit-planner",
    "/client/success-story",
    "/client/live-feed"
  ],
  "center": [
    "/center-incharge/central-openings",
    "/center-incharge/meetings",
    "/center-incharge/dashboard",
    "/center-incharge/alerts",
    "/center-incharge/team",
    "/center-incharge/project-details",
    "/center-incharge/student-credentials",
    "/center-incharge/ppe-upload",
    "/center-incharge/documentation/medical",
    "/center-incharge/documentation/insurance",
    "/center-incharge/documentation/apaar",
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
    const dockItems = role === "client" ? CLIENT_DOCK_ITEMS : [groups[0].items[0]];
    const drawer = getMobileNavigation(role, dockItems);
    const mobilePaths = [...paths(dockItems), ...paths(drawer)];
    assert.deepEqual(mobilePaths.sort(), groups.flatMap((group) => paths(group.items)).sort());
    assert.equal(new Set(mobilePaths).size, mobilePaths.length);
    assert.ok(drawer.some((item) => item.heading));
  });
}

test("Module Content belongs to Super Admin Administration", () => {
  const sections = ROLE_NAVIGATION.vertical;
  const containing = sections.filter((section) => section.items.some((item) => item.path === "/super-admin/module-content"));
  assert.deepEqual(containing.map((section) => section.title), ["Administration"]);
});

test("Super Admin Performance Tracking groups the two performance destinations", () => {
  const group = ROLE_NAVIGATION.vertical.flatMap((section) => section.items)
    .find((item) => item.label === "Performance Tracking");
  assert.deepEqual(group?.children.map((item) => item.label), ["Project Lead Performance", "Employee Performance"]);
});

test("client Compliances and Audit contains Reports and Visit Planner on desktop and mobile", () => {
  const title = "Compliances and Audit";
  const desktop = ROLE_NAVIGATION.client.find((group) => group.title === title);
  assert.deepEqual(paths(desktop.items), ["/client/reports", "/client/visit-planner"]);

  const drawer = getMobileNavigation("client", CLIENT_DOCK_ITEMS);
  const start = drawer.findIndex(({ heading }) => heading === title);
  assert.ok(start >= 0);
  assert.deepEqual(paths(drawer.slice(start + 1)), paths(desktop.items));
});

test("client Project Insights exposes exactly four destinations in order on desktop and mobile", () => {
  const labels = ["Project Details", "Events", "Gallery", "Live Feed"];
  const title = "Project Insights";
  const section = ROLE_NAVIGATION.client.find((group) => group.title === title);
  assert.deepEqual(section.items.map(({ label }) => label), labels);

  const drawer = getMobileNavigation("client", CLIENT_DOCK_ITEMS);
  const start = drawer.findIndex(({ heading }) => heading === title);
  const end = drawer.findIndex(({ heading }, index) => heading && index > start);
  assert.ok(start >= 0 && end > start);
  assert.deepEqual(drawer.slice(start + 1, end).map(({ label }) => label), labels);
});

test("Center Incharge documentation groups all four batch records on desktop and mobile", () => {
  const labels = ["PPE Kit", "Medical Certificate", "Insurance", "APAAR ID"];
  const group = ROLE_NAVIGATION.center.find(item => item.title === "Documentation");
  assert.deepEqual(group.items.map(item => item.label), labels);
  const mobile = getMobileNavigation("center", []);
  const start = mobile.findIndex(item => item.heading === "Documentation");
  assert.ok(start >= 0);
  assert.deepEqual(mobile.slice(start + 1, start + 5).map(item => item.label), labels);
});
