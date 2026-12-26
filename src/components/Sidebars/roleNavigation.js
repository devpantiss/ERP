import * as Icons from "lucide-react";
import { PROJECT_LEAD_MENU } from "../../pages/ProjectLead/projectLeadConfig.js";
import { CENTER_MENU_ITEMS, DOCUMENT_TABS } from "./centerInchargeMenu.js";

const trainer_TOP_MENU = [
  { label: "Central Openings", path: "/trainer/central-openings", icon: Icons.Briefcase },
  { label: "Dashboard", path: "/trainer/dashboard", icon: Icons.LayoutDashboard },
  { label: "Teaching Management", path: "/trainer/teaching-management", icon: Icons.GraduationCap },
  { label: "Exposure Visits", path: "/trainer/exposure-visits", icon: Icons.MapPin },
  { label: "Testimonials", path: "/trainer/testimonials", icon: Icons.Quote },
];

const trainer_HR_MENU = [
  { label: "Leave Management", path: "/trainer/hr/leave", icon: Icons.CalendarDays },
  { label: "Salary", path: "/trainer/hr/salary", icon: Icons.IndianRupee },
  { label: "Reimbursement", path: "/trainer/hr/reimbursement", icon: Icons.Receipt },
];

const trainer_BOTTOM_MENU = [
  { label: "Grievance Portal", path: "/trainer/grievance", icon: Icons.MessageSquareWarning },
  { label: "Profile", path: "/trainer/profile", icon: Icons.UserRoundPen },
];

const mobilizer_TOP_MENU = [
  { label: "Central Openings", path: "/mobilizer/central-openings", icon: Icons.Briefcase },
  { label: "Dashboard", path: "/mobilizer/dashboard", icon: Icons.LayoutDashboard },
  { label: "Community Engagement", path: "/mobilizer/community-engagement", icon: Icons.CalendarCheck2 },
  { label: "Candidate Enrollment", path: "/mobilizer/student-enrollment", icon: Icons.Users },
];

const mobilizer_HR_MENU = [
  { label: "Attendance", path: "/mobilizer/hr/attendance", icon: Icons.UserCheck },
  { label: "Leave Management", path: "/mobilizer/hr/leave", icon: Icons.CalendarDays },
  { label: "Tour Application", path: "/mobilizer/hr/tour", icon: Icons.MapPinned },
  { label: "Salary", path: "/mobilizer/hr/salary", icon: Icons.IndianRupee },
  { label: "Reimbursement", path: "/mobilizer/hr/reimbursement", icon: Icons.Receipt },
];

const mobilizer_BOTTOM_MENU = [
  { label: "Grievance Portal", path: "/mobilizer/grievance", icon: Icons.MessageSquareWarning },
  { label: "Profile", path: "/mobilizer/profile", icon: Icons.UserRoundPen },
];

const placement_TOP_MENU = [
  { label: "Central Openings", path: "/placement-officer/central-openings", icon: Icons.Briefcase },
  { label: "Dashboard", path: "/placement-officer/dashboard", icon: Icons.LayoutDashboard },
  { label: "Company Database", path: "/placement-officer/company-database", icon: Icons.Building2 },
  { label: "Opening Dashboard", path: "/placement-officer/job-openings", icon: Icons.LayoutDashboard },
  { label: "Placement Drives", path: "/placement-officer/placement-drives", icon: Icons.CalendarCheck },
  { label: "Placement List", path: "/placement-officer/placements-list", icon: Icons.List },
  { label: "Testimonials", path: "/placement-officer/testimonials", icon: Icons.Quote },
];

const placement_HR_MENU = [
  { label: "Attendance", path: "/placement-officer/hr/attendance", icon: Icons.UserCheck },
  { label: "Leave Management", path: "/placement-officer/hr/leave", icon: Icons.CalendarDays },
  { label: "Tour Application", path: "/placement-officer/hr/tour", icon: Icons.MapPinned },
  { label: "Salary", path: "/placement-officer/hr/salary", icon: Icons.IndianRupee },
  { label: "Reimbursement", path: "/placement-officer/hr/reimbursement", icon: Icons.Receipt },
];

const placement_BOTTOM_MENU = [
  { label: "Grievance Portal", path: "/placement-officer/grievance", icon: Icons.MessageSquareWarning },
  { label: "Profile", path: "/placement-officer/profile", icon: Icons.UserRoundPen },
];

const project_MENU_ITEMS = [
  {
    label: "Dashboard",
    path: "/project-head/dashboard",
    icon: Icons.LayoutDashboard,
  },
  ...PROJECT_LEAD_MENU,
  {
    label: "Project Details",
    path: "/admin/project-details-reports",
    icon: Icons.Briefcase,
  },
  {
    label: "Invoices",
    path: "/admin/invoices",
    icon: Icons.ReceiptText,
  },
  {
    label: "Fee Collection",
    path: "/admin/fee-collection",
    icon: Icons.IndianRupee,
  },
  {
    label: "Live Feed",
    path: "/admin/live-feed",
    icon: Icons.Radio,
  },
  {
    label: "Approvals",
    icon: Icons.FileCheck,
    key: "approvals",
    children: [
      {
        label: "Tour Approvals",
        path: "/admin/approvals/tour",
        icon: Icons.MapPinned,
      },
      {
        label: "Leave Approvals",
        path: "/admin/approvals/leave",
        icon: Icons.CalendarDays,
      },
      {
        label: "Salary Approvals",
        path: "/admin/approvals/salary",
        icon: Icons.Wallet,
      },
      {
        label: "Reimbursement Approvals",
        path: "/admin/approvals/reimbursements",
        icon: Icons.HandCoins,
      },
      {
        label: "Operations Approvals",
        path: "/admin/approvals/operations",
        icon: Icons.FileCheck,
      },
    ],
  },
  {
    label: "Employee List",
    path: "/admin/employee-list",
    icon: Icons.Users,
  },
  {
    label: "HR Entitlement",
    icon: Icons.CalendarCheck,
    key: "hr-entitlement",
    children: [
      {
        label: "Attendance",
        path: "/admin/hr/attendance",
        icon: Icons.CalendarCheck,
      },
      {
        label: "Leave Management",
        path: "/admin/hr/leave",
        icon: Icons.CalendarDays,
      },
      {
        label: "Salary",
        path: "/admin/hr/salary",
        icon: Icons.Wallet,
      },
      {
        label: "Reimbursement",
        path: "/admin/hr/reimbursement",
        icon: Icons.HandCoins,
      },
    ],
  },
  {
    label: "Testimonials",
    path: "/admin/testimonials",
    icon: Icons.Quote,
  },
  {
    label: "Profile",
    path: "/admin/profile",
    icon: Icons.UserRoundPen,
  },
];

const vertical_SECTIONS = [
  { key: "procurement", title: "Procurement", icon: Icons.ShoppingCart, items: [{ label: "Approvals & Processing", path: "/super-admin/procurement", icon: Icons.ShoppingCart }] },
  {
    key: "performance",
    title: "Performance Tracking",
    icon: Icons.TrendingUp,
    items: [
      { label: "Project Lead Performance", path: "/super-admin/project-lead-monitoring", icon: Icons.FileCheck },
      { label: "Employee Performance", path: "/super-admin/employee-performance", icon: Icons.Users },
    ],
  },
  { key: "alerts", title: "Alerts", icon: Icons.Bell, items: [{ label: "Alerts", path: "/super-admin/alerts", icon: Icons.Bell }] },
  {
    key: "project-details",
    title: "Projects",
    icon: Icons.FolderKanban,
    items: [
      { label: "Project Details", path: "/super-admin/project-details", icon: Icons.FolderKanban },
      { label: "Student Credentials", path: "/super-admin/student-credentials", icon: Icons.KeyRound },
    ],
  },
  {
    key: "live-feed",
    title: "Live Feed",
    icon: Icons.Camera,
    items: [
      { label: "Live Feed Viewer", path: "/super-admin/live-feed", icon: Icons.Camera },
    ],
  },
  {
    key: "approvals",
    title: "Approvals",
    icon: Icons.FileCheck,
    items: [
      { label: "Tour Approvals", path: "/super-admin/approvals/tour", icon: Icons.MapPinned },
      { label: "Leave Approvals", path: "/super-admin/approvals/leave", icon: Icons.CalendarDays },
      { label: "Salary Approvals", path: "/super-admin/approvals/salary", icon: Icons.Wallet },
      { label: "Invoice Approvals", path: "/super-admin/approvals/invoices", icon: Icons.ReceiptText },
      { label: "Reimbursement Approvals", path: "/super-admin/approvals/reimbursements", icon: Icons.HandCoins },
      { label: "Operations Approvals", path: "/super-admin/approvals/operations", icon: Icons.FileCheck },
    ],
  },
  {
    key: "grievances",
    title: "Grievances",
    icon: Icons.MessageSquareWarning,
    items: [
      { label: "Grievance Tracker", path: "/super-admin/grievance-tracker", icon: Icons.MessageSquareWarning },
    ],
  },
  {
    key: "finance",
    title: "Project Budgets",
    icon: Icons.Wallet,
    items: [
      { label: "Budgets & Tranches", path: "/super-admin/project-budgets", icon: Icons.Wallet },
      { label: "Finance Handoff", path: "/super-admin/finance-handoff", icon: Icons.ReceiptText },
    ],
  },
  {
    key: "access",
    title: "Access Control",
    icon: Icons.Lock,
    items: [
      { label: "Access & Target", path: "/super-admin/access-target", icon: Icons.Target },
      { label: "User Management", path: "/super-admin/user-management", icon: Icons.UserPlus },
      { label: "Create Projects", path: "/super-admin/create-projects", icon: Icons.FolderKanban },
    ],
  },
  {
    key: "account",
    title: "Settings",
    icon: Icons.Settings,
    items: [
      { label: "Platform Settings", path: "/super-admin/settings", icon: Icons.Settings },
      { label: "Profile", path: "/super-admin/profile", icon: Icons.UserRoundPen },
    ],
  },
];

const executive_SECTIONS = [
  {
    key: "intelligence",
    title: "Executive Intelligence",
    icon: Icons.LayoutDashboard,
    items: [
      { label: "Executive Console", path: "/executive", icon: Icons.LayoutDashboard },
      { label: "Global Operations", path: "/executive/operations", icon: Icons.Globe },
      { label: "Performance ROI", path: "/executive/performance", icon: Icons.TrendingUp },
    ],
  },
  {
    key: "financials",
    title: "Grants & Financials",
    icon: Icons.Wallet,
    items: [
      { label: "Grant Management", path: "/executive/grants", icon: Icons.Gem },
      { label: "Expenditure Tracking", path: "/executive/expenditure", icon: Icons.Wallet },
      { label: "Funding Pipeline", path: "/executive/funding", icon: Icons.Boxes },
    ],
  },
  {
    key: "governance",
    title: "Compliance & Audit",
    icon: Icons.Scale,
    items: [
      { label: "ISO/NSDC Standards", path: "/executive/compliance", icon: Icons.Scale },
      { label: "Periodic Audits", path: "/executive/audits", icon: Icons.ClipboardCheck },
      { label: "Risk Management", path: "/executive/risk", icon: Icons.ShieldAlert },
    ],
  },
  {
    key: "strategy",
    title: "Strategic Roadmap",
    icon: Icons.Milestone,
    items: [
      { label: "Expansion Goals", path: "/executive/roadmap", icon: Icons.Milestone },
      { label: "Strategic Planning", path: "/executive/strategy", icon: Icons.FileText },
      { label: "Forecasting", path: "/executive/forecast", icon: Icons.Activity },
    ],
  },
  {
    key: "access",
    title: "Access Control",
    icon: Icons.UserCheck,
    items: [
      { label: "Credentials Manager", path: "/executive/credentials", icon: Icons.UserCheck },
      { label: "Role Authority", path: "/executive/roles", icon: Icons.ShieldAlert },
    ],
  },
  {
    key: "account",
    title: "Master Settings",
    icon: Icons.Settings,
    items: [
      { label: "Platform Settings", path: "/executive/settings", icon: Icons.Settings },
      { label: "Executive Profile", path: "/executive/profile", icon: Icons.UserRoundPen },
    ],
  },
];

const client_NAV_ITEMS = [
  { label: "Dashboard", shortLabel: "Home", path: "/client/dashboard", icon: Icons.LayoutDashboard },
  { label: "Project Details", path: "/client/projects", icon: Icons.FolderKanban },
  { label: "Events", path: "/client/events", icon: Icons.CalendarDays },
  { label: "Gallery", path: "/client/gallery", icon: Icons.Images },
  { label: "Reports", path: "/client/reports", icon: Icons.FileText },
  { label: "Visit Planner", path: "/client/visit-planner", icon: Icons.CalendarDays },
  { label: "Success Story", shortLabel: "Story", path: "/client/success-story", icon: Icons.PlayCircle },
  { label: "Live Feed", shortLabel: "Live", path: "/client/live-feed", icon: Icons.Radio },
];

const pick = (items, labels) => labels.map((label) => {
  const item = items.find((entry) => entry.label === label);
  if (!item) throw new Error(`Missing navigation item: ${label}`);
  return item;
});
const overview = (items) => {
  const base = items[0].path.split("/")[1];
  return section("Overview", [...items, { label: "Meetings", path: `/${base}/meetings`, icon: Icons.Video }]);
};
const section = (title, items) => ({ title, items });
const hr = (items) => ({ label: "HR Entitlement", icon: Icons.CalendarCheck, children: items });
const projectItems = project_MENU_ITEMS;
const superItems = Object.fromEntries(vertical_SECTIONS.map((entry) => [entry.key, entry]));
const superGroup = (key) => ({ label: superItems[key].title, icon: superItems[key].icon, children: superItems[key].items });
export const CLIENT_DOCK_ITEMS = pick(client_NAV_ITEMS, ["Dashboard"]);

export const ROLE_NAVIGATION = {
  trainer: [
    overview(pick(trainer_TOP_MENU, ["Dashboard"])),
    section("Training delivery", pick(trainer_TOP_MENU, ["Teaching Management", "Exposure Visits", "Testimonials"])),
    section("Placements", pick(trainer_TOP_MENU, ["Central Openings"])),
    section("My workspace", [hr(trainer_HR_MENU), ...trainer_BOTTOM_MENU]),
  ],
  mobilizer: [
    overview(pick(mobilizer_TOP_MENU, ["Dashboard"])),
    section("Mobilization", pick(mobilizer_TOP_MENU, ["Community Engagement", "Candidate Enrollment"])),
    section("Placements", pick(mobilizer_TOP_MENU, ["Central Openings"])),
    section("My workspace", [hr(mobilizer_HR_MENU), ...mobilizer_BOTTOM_MENU]),
  ],
  placement: [
    overview(pick(placement_TOP_MENU, ["Dashboard"])),
    section("Employers & opportunities", pick(placement_TOP_MENU, ["Company Database", "Opening Dashboard", "Central Openings"])),
    section("Placement delivery", pick(placement_TOP_MENU, ["Placement Drives", "Placement List", "Testimonials"])),
    section("My workspace", [hr(placement_HR_MENU), ...placement_BOTTOM_MENU]),
  ],
  project: [
    overview(pick(projectItems, ["Dashboard", "Alerts"])),
    section("Project operations", pick(projectItems, ["Project Details", "Center-wise Team Setup", "Employee List", "Live Feed"])),
    section("Quality & reporting", pick(projectItems, ["Client Visit Tracking", "QC Audits", "Report Submission", "Testimonials"])),
    section("Placements", pick(projectItems, ["Central Openings"])),
    section("Finance & approvals", pick(projectItems, ["Approvals", "Procurement Requests", "Tranche Invoices", "Invoices", "Fee Collection"])),
    section("My workspace", pick(projectItems, ["HR Entitlement", "Profile"])),
  ],
  center: [
    overview(pick(CENTER_MENU_ITEMS, ["Dashboard", "Alerts"])),
    section("Center operations", pick(CENTER_MENU_ITEMS, ["Project Details", "Student Credentials", "Center Team", "Testimonials"])),
    section("Documentation", DOCUMENT_TABS),
    section("Placements", pick(CENTER_MENU_ITEMS, ["Central Openings"])),
    section("Finance & requests", pick(CENTER_MENU_ITEMS, ["Procurement Requests", "Raise Invoices"])),
    section("My workspace", pick(CENTER_MENU_ITEMS, ["HR Entitlement", "Profile"])),
  ],
  vertical: [
    overview([{ label: "Dashboard", path: "/super-admin/dashboard", icon: Icons.LayoutDashboard }, ...superItems.alerts.items]),
    section("Program oversight", [...superItems["project-details"].items,
      { label: "Client Visit Tracking", path: "/super-admin/client-visits", icon: Icons.CalendarCheck },
      superGroup("performance"), ...superItems["live-feed"].items]),
    section("Finance & governance", [superGroup("approvals"), ...superItems.procurement.items, ...superItems.finance.items, ...superItems.grievances.items]),
    section("Administration", [
      superGroup("access"),
      { label: "Module Content", path: "/super-admin/module-content", icon: Icons.BookOpen },
      ...superItems.account.items,
    ]),
  ],
  executive: executive_SECTIONS.map((entry) => section(entry.title, entry.items)),
  client: [
    overview(pick(client_NAV_ITEMS, ["Dashboard"])),
    section("Project Insights", pick(client_NAV_ITEMS, ["Project Details", "Events", "Gallery", "Live Feed"])),
    section("Impact", pick(client_NAV_ITEMS, ["Success Story"])),
    section("Compliances and Audit", pick(client_NAV_ITEMS, ["Reports", "Visit Planner"])),
  ],
};

export function getMobileNavigation(role, dockItems = []) {
  const dockPaths = new Set(dockItems.map((item) => item.path));
  return ROLE_NAVIGATION[role].flatMap((group) => {
    const items = group.items.filter((item) => !dockPaths.has(item.path)).map((item) => item.children
      ? { ...item, children: item.children.filter((child) => !dockPaths.has(child.path)) }
      : item).filter((item) => !item.children || item.children.length);
    return items.length ? [{ heading: group.title }, ...items] : [];
  });
}
