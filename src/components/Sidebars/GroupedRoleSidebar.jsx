import { PRODUCT_BRAND } from "../../config/brand";
import BrandMark from "../common/BrandMark";
import useSidebarExpansion from "./useSidebarExpansion";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, LogOut } from "lucide-react";
import GroupedNavigation from "./GroupedNavigation";
import { ROLE_NAVIGATION } from "./roleNavigation";
import "./groupedNavigation.css";

export default function GroupedRoleSidebar({ role, title, logoutPath = "/", onLogout }) {
  const { collapsed, setCollapsed, onPointerEnter, onPointerLeave } = useSidebarExpansion();
  return (
    <aside className="grouped-sidebar-rail">
      <div data-collapsed={collapsed} onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave} className="perf-sidebar grouped-role-sidebar">
        <header className="grouped-sidebar-header">
          <BrandMark className="grouped-sidebar-brand" />
          <span className="perf-sidebar-label">{title}</span>
          <button type="button" aria-label={`${collapsed ? "Expand" : "Collapse"} ${title} sidebar`} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          </button>
        </header>
        <GroupedNavigation key={role} groups={ROLE_NAVIGATION[role]} label={`${title} navigation`} collapsed={collapsed} onExpand={() => setCollapsed(false)} />
        <footer className="grouped-sidebar-footer">
          <Link to={logoutPath} onClick={onLogout ?? (() => sessionStorage.removeItem("staffWorkspace"))} title="Log out" className="grouped-nav-link"><LogOut size={18} aria-hidden="true" /><span className="perf-sidebar-label">Log Out</span></Link>
          <span className="perf-sidebar-label grouped-sidebar-caption"><span>{PRODUCT_BRAND.name}</span><small>{PRODUCT_BRAND.initiative}</small></span>
        </footer>
      </div>
    </aside>
  );
}
