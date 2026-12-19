import { BriefcaseBusiness, Building2, GraduationCap } from "lucide-react";
import { NavLink } from "react-router-dom";

const portals = [
  { to: "/", label: "Employee", icon: BriefcaseBusiness },
  { to: "/client-login", label: "Client", icon: Building2 },
  { to: "/lms-login", label: "LMS", icon: GraduationCap },
];

export default function PortalSwitcher() {
  return (
    <nav aria-label="Sign-in portal" className="portal-switcher">
      {portals.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} end state={{ authSwitch: true }}>
          <Icon size={16} aria-hidden="true" />{label}
        </NavLink>
      ))}
    </nav>
  );
}
