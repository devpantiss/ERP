import { getMobileNavigation } from "../Sidebars/roleNavigation";
import WorkspacePage from "../common/WorkspacePage";
import WorkspaceHeader from "../common/WorkspaceHeader";
import useRoleTheme from "../../theme/useRoleTheme";
import { Outlet } from "react-router-dom";
import SuperAdminSidebar from "../Sidebars/SuperAdminSidebar";
import MobileBottomDock from "../common/MobileBottomDock";
import { LayoutDashboard, FolderKanban, Camera, Target } from "lucide-react";

/* ─── Dock config ─── */
const DOCK_ITEMS = [
  { label: "Dashboard", shortLabel: "Home", path: "/super-admin/dashboard", icon: LayoutDashboard },
  { label: "Projects", path: "/super-admin/project-details", icon: FolderKanban },
  { label: "Live Feed", shortLabel: "Live", path: "/super-admin/live-feed", icon: Camera },
  { label: "Access & Target", shortLabel: "Access", path: "/super-admin/access-target", icon: Target },
];


const ACCENT = {
  activeBg: "bg-red-500/10",
  activeText: "text-red-500",
  dot: "bg-red-500",
  headerText: "text-red-500",
};

const SuperAdminLayout = () => {
  useRoleTheme("vertical");
  return (
    <div className="role-shell relative flex h-screen overflow-hidden bg-[#020617]">
      {/* Background grid */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          backgroundImage: `
            linear-gradient(rgba(239, 68, 68, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(239, 68, 68, 0.03) 1px, transparent 1px)
          `,
          backgroundSize: "40px 40px",
        }}
      />

      {/* Ambient glow */}
      <div className="fixed top-0 left-1/3 w-[600px] h-[600px] bg-red-500/5 rounded-full blur-[200px] pointer-events-none" />
      <div className="fixed bottom-0 right-1/4 w-[400px] h-[400px] bg-red-600/3 rounded-full blur-[150px] pointer-events-none" />

      {/* Sidebar */}
      <SuperAdminSidebar />

      {/* Main content */}
      <main
        className="relative z-10 h-screen min-w-0 flex-1 workspace-main-scroll overflow-y-auto overflow-x-hidden pb-24 md:pb-8"
        style={{
          scrollbarWidth: "thin",
          scrollbarColor: "#1e293b transparent",
        }}
      >
          <WorkspaceHeader role="Super Admin" basePath="/super-admin" />
        <WorkspacePage><Outlet /></WorkspacePage>
      </main>

      {/* ================= MOBILE DOCK ================= */}
      <MobileBottomDock
        dockItems={DOCK_ITEMS}
        drawerItems={getMobileNavigation("vertical", DOCK_ITEMS)}
        accentClass={ACCENT}
        roleLabel="Vertical Head"
      />
    </div>
  );
};

export default SuperAdminLayout;
