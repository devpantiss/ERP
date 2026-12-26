import { isValidElement } from "react";
import {
  BadgeCheck, BookOpen, BriefcaseBusiness, Building2, CalendarCheck, CalendarDays,
  ChartColumn, CircleCheck, CircleX, Clock, GraduationCap, Landmark, Percent,
  RefreshCw, Send, TriangleAlert, UserCheck, Users,
} from "lucide-react";

const symbols = {
  "Total Enrolled": GraduationCap, "Pending Review": Clock, "Training Centers": Landmark,
  "Active Trainers": Users, "Avg Completion": Percent, "Modules Delivered": BookOpen,
  "Total Placed": UserCheck, "Active Drives": BriefcaseBusiness, "Conversion Rate": Percent,
  "Partner Companies": Building2, "Avg Trainer Attend.": CalendarCheck,
  "Avg Mobilizer Attend.": Users, "Low Attend. Alerts": TriangleAlert, "Today's Sync": RefreshCw,
  "Working Days": CalendarDays, "On-time": CalendarCheck, Late: Clock, Present: UserCheck,
  Approved: BadgeCheck, Rejected: CircleX, Pending: Clock, Planned: CalendarDays,
  Completed: CircleCheck, Submitted: Send,
};

export default function SummaryCard({ label, value, icon, tone, sub, children }) {
  const Icon = icon || symbols[label] || ChartColumn;
  return (
    <div className="directory-stat" data-tone={tone || "auto"}>
      <div><p>{label}</p><strong>{value}</strong>{sub && <small>{sub}</small>}</div>
      <span className="workspace-metric-icon" aria-hidden="true">
        {children || (isValidElement(icon) ? icon : <Icon size={19} />)}
      </span>
    </div>
  );
}
