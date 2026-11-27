import BrandMark from "../common/BrandMark";
import useSidebarExpansion from "../Sidebars/useSidebarExpansion";
import GroupedNavigation from "../Sidebars/GroupedNavigation";
import { ROLE_NAVIGATION, getMobileNavigation } from "../Sidebars/roleNavigation";
import "../Sidebars/groupedNavigation.css";
import WorkspacePage from "../common/WorkspacePage";
import WorkspaceHeader from "../common/WorkspaceHeader";
import useRoleTheme from "../../theme/useRoleTheme";
import { useMemo } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, FileText, FolderKanban, LayoutDashboard, LogOut, PlayCircle, Radio, UserRound } from "lucide-react";
import MobileBottomDock from "../common/MobileBottomDock";
import { getStoredClient } from "../../pages/Client/clientPortalData";

const NAV_ITEMS = [
  { label: "Dashboard", shortLabel: "Home", path: "/client/dashboard", icon: LayoutDashboard },
  { label: "Projects", path: "/client/projects", icon: FolderKanban },
  { label: "Reports", path: "/client/reports", icon: FileText },
  { label: "Success Story", shortLabel: "Story", path: "/client/success-story", icon: PlayCircle },
  { label: "Live Feed", shortLabel: "Live", path: "/client/live-feed", icon: Radio },
];

const ACCENT = {
  activeBg: "bg-teal-500/10",
  activeText: "text-teal-200",
  dot: "bg-teal-300",
  headerText: "text-teal-200",
};

export default function ClientLayout() {
  useRoleTheme("client");
  const navigate = useNavigate();
  const client = useMemo(() => getStoredClient(), []);
  const { collapsed, setCollapsed, onPointerEnter, onPointerLeave } = useSidebarExpansion();

  const logout = () => {
    localStorage.removeItem("clientSession");
    navigate("/client-login");
  };

  return (
    <div className="role-shell client-portal flex min-h-screen bg-[#06090d] text-white">
      <aside
        data-collapsed={collapsed}
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        className="perf-sidebar sticky top-0 hidden h-screen flex-col border-r border-slate-700/60 bg-[#0b1118]/95 md:flex [--sidebar-expanded-width:18rem]"
      >
        <div className="client-sidebar-header flex h-16 items-center justify-between gap-3 border-b border-slate-700/60 px-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-teal-300/20 bg-teal-500/10">
            <BrandMark />
          </div>
            <div className="perf-sidebar-label min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">Client Portal</p>
              <p className="truncate text-xs text-white/40">{client.name}</p>
            </div>
          <button
            type="button"
            onClick={() => setCollapsed((current) => !current)}
            className="rounded-xl p-2 text-white/55 transition hover:bg-white/[0.06] hover:text-white"
            aria-label={collapsed ? "Expand client sidebar" : "Collapse client sidebar"}
            aria-expanded={!collapsed}
          >
            {collapsed ? <ChevronRight size={17} className="shrink-0" /> : <ChevronLeft size={17} className="shrink-0" />}
          </button>
        </div>

        <GroupedNavigation groups={ROLE_NAVIGATION.client} label="Client navigation" collapsed={collapsed} onExpand={() => setCollapsed(false)} />

        <div className="border-t border-slate-700/60 p-4">
            <div className="client-sidebar-account perf-sidebar-label mb-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4">
            <UserRound size={18} className="mb-2 text-teal-200" />
            <p className="text-sm font-semibold text-white">{client.contact}</p>
            <p className="text-xs text-white/40">{client.designation}</p>
            </div>
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm text-red-300 transition hover:bg-red-500/10"
          >
            <LogOut size={17} className="h-[17px] w-[17px] shrink-0" />
            <span className="perf-sidebar-label">Log Out</span>
          </button>
            <Link to="/" className="perf-sidebar-label mt-2 block px-4 text-xs text-white/35 hover:text-white/60">
            Back to website
            </Link>
        </div>
      </aside>

      <div className="relative min-w-0 flex-1 overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(20,83,45,0.14),transparent_34%),linear-gradient(180deg,rgba(15,23,42,0.92),rgba(2,6,11,0.98))]" />
          <div className="absolute inset-0 opacity-[0.12] bg-[linear-gradient(to_right,rgba(148,163,184,0.14)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.12)_1px,transparent_1px)] bg-size-[52px_52px]" />
        </div>

        <main className="relative z-10 pb-24 md:pb-0">
          <WorkspaceHeader role="Client" basePath="/client" />
          <div className="mx-auto w-full max-w-[1500px] px-4 py-6 md:px-8 md:py-8">
            <WorkspacePage><Outlet /></WorkspacePage>
          </div>
        </main>
      </div>

      <MobileBottomDock
        dockItems={NAV_ITEMS.slice(0, 3)}
        drawerItems={[...getMobileNavigation("client", NAV_ITEMS.slice(0, 3)), { heading: "Account" }, { label: "Client Login", path: "/client-login", icon: LogOut }]}
        accentClass={ACCENT}
        roleLabel={`${client.name} Portal`}
      />
    </div>
  );
}
