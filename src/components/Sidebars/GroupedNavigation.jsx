import { useId, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ChevronDown } from "lucide-react";

function NavigationItem({ item, child = false }) {
  const Icon = item.icon;
  return (
    <NavLink to={item.path} end={item.path.endsWith("/dashboard") || item.path === "/executive"} title={item.label} className={({ isActive }) => `grouped-nav-link${child ? " grouped-nav-child" : ""}${isActive ? " is-active" : ""}`}>
      <Icon size={child ? 15 : 18} aria-hidden="true" />
      <span className="perf-sidebar-label">{item.label}</span>
    </NavLink>
  );
}

function NavigationGroup({ item }) {
  const { pathname } = useLocation();
  const id = useId();
  const active = item.children.some((child) => child.path === pathname);
  const [expanded, setExpanded] = useState(null);
  const open = expanded ?? active;
  const Icon = item.icon;
  return (
    <div className="grouped-nav-subgroup">
      <button type="button" className={`grouped-nav-link${active ? " is-active" : ""}`} aria-label={item.label} aria-expanded={open} aria-controls={id} title={item.label} onClick={() => setExpanded(!open)}>
        <Icon size={18} aria-hidden="true" /><span className="perf-sidebar-label">{item.label}</span>
        <ChevronDown size={14} aria-hidden="true" className={`grouped-nav-chevron${open ? " is-open" : ""}`} />
      </button>
      {open && <div id={id} className="grouped-nav-children">{item.children.map((child) => <NavigationItem key={child.path} item={child} child />)}</div>}
    </div>
  );
}

function NavigationSection({ group, collapsed, onExpand }) {
  const { pathname } = useLocation();
  const id = useId();
  const active = group.items.some((item) => (item.children || [item]).some((link) =>
    link.path === pathname || (link.path !== "/executive" && pathname.startsWith(`${link.path}/`))
  ));
  const [expanded, setExpanded] = useState(null);
  const open = expanded ?? active;
  const Icon = group.items[0].icon;

  return (
    <section className="grouped-nav-section" aria-label={group.title}>
      <h2 className="grouped-nav-section-heading">
        <button type="button" className={`grouped-nav-link grouped-nav-section-toggle${active ? " is-active" : ""}`} aria-label={group.title} title={group.title} aria-expanded={open} aria-controls={id} onClick={() => { if (collapsed) { onExpand?.(); setExpanded(true); } else setExpanded(!open); }}>
          <Icon size={18} aria-hidden="true" />
          <span className="perf-sidebar-label">{group.title}</span>
          <ChevronDown size={14} aria-hidden="true" className={`grouped-nav-chevron${open ? " is-open" : ""}`} />
        </button>
      </h2>
      <div id={id} hidden={!open} className="grouped-nav-section-items">
        {group.items.map((item) => item.children ? <NavigationGroup key={`${item.label}-${pathname}`} item={item} /> : <NavigationItem key={item.path} item={item} child />)}
      </div>
    </section>
  );
}

export default function GroupedNavigation({ groups, label, collapsed = false, onExpand }) {
  const { pathname } = useLocation();
  return (
    <nav className="grouped-navigation" aria-label={label}>
      {groups.map((group) => <NavigationSection key={`${group.title}-${pathname}`} group={group} collapsed={collapsed} onExpand={onExpand} />)}
    </nav>
  );
}
