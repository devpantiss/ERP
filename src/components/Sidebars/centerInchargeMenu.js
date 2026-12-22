import { KeyRound, LayoutDashboard, Users, Briefcase, ShieldCheck, ReceiptText, Quote, CalendarCheck, CalendarDays, Wallet, HandCoins, UserRoundPen, Bell, ShoppingCart } from "lucide-react";

export const CENTER_MENU_ITEMS = [
  { label: "Central Openings", path: "/center-incharge/central-openings", icon: Briefcase },
  { label: "Dashboard", shortLabel: "Home", path: "/center-incharge/dashboard", icon: LayoutDashboard },
  { label: "Alerts", path: "/center-incharge/alerts", icon: Bell },
  { label: "Center Team", shortLabel: "Team", path: "/center-incharge/team", icon: Users },
  { label: "Project Details", path: "/center-incharge/project-details", icon: Briefcase },
  { label: "Student Credentials", path: "/center-incharge/student-credentials", icon: KeyRound },
  { label: "PPE Upload", path: "/center-incharge/ppe-upload", icon: ShieldCheck },
  { label: "Procurement Requests", path: "/center-incharge/procurement", icon: ShoppingCart },
  { label: "Raise Invoices", path: "/center-incharge/invoices", icon: ReceiptText },
  { label: "HR Entitlement", key: "hr-entitlement", icon: CalendarCheck, children: [
    { label: "Attendance", path: "/center-incharge/hr/attendance", icon: CalendarCheck },
    { label: "Leave Management", path: "/center-incharge/hr/leave", icon: CalendarDays },
    { label: "Salary", path: "/center-incharge/hr/salary", icon: Wallet },
    { label: "Reimbursement", path: "/center-incharge/hr/reimbursement", icon: HandCoins },
  ] },
  { label: "Testimonials", path: "/center-incharge/testimonials", icon: Quote },
  { label: "Profile", path: "/center-incharge/profile", icon: UserRoundPen },
];
