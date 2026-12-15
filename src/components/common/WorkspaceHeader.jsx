import MeetingBell from "../../features/meetings/MeetingBell";
import { PRODUCT_BRAND } from "../../config/brand";
import BrandMark from "./BrandMark";
import { Link, useLocation } from "react-router-dom";
import { ChevronRight } from "lucide-react";

const SECTION_LABELS = {
  "project-lead-monitoring": "Project Lead Performance",
  "project-lead-work": "Project Lead Work Register",
  dashboard: "Overview", hr: "HR entitlement", "student-enrollment": "Candidate enrollment",
  "teaching-management": "Teaching management", "live-feed": "Live monitoring",
  "community-engagement": "Community engagement", "exposure-visits": "Exposure visits",
  "placement-list": "Placement list", "job-openings": "Job openings",
};

export default function WorkspaceHeader({ role, basePath }) {
  const { pathname } = useLocation();
  const section = pathname.split("/").filter(Boolean)[1] || "dashboard";
  const label = SECTION_LABELS[section] || section.replaceAll("-", " ");

  return (
    <header className="workspace-masthead">
      <Link to={`${basePath}/dashboard`} className="workspace-wordmark" aria-label={`${role} dashboard`}>
        <span className="workspace-wordmark-icon"><BrandMark /></span>
        <span className="workspace-brand-copy"><strong>{PRODUCT_BRAND.name}</strong><small>{PRODUCT_BRAND.initiative}</small></span>
      </Link>
      <div className="workspace-location" aria-label="Current workspace">
        <span>{role}</span><ChevronRight size={13} aria-hidden="true" /><span className="workspace-location-current">{label}</span>
      </div>
      <MeetingBell basePath={basePath} />
      <span className="workspace-role-badge" style={{ marginLeft: 0 }}><i aria-hidden="true" />{role}</span>
    </header>
  );
}
