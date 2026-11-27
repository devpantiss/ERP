import { getMobileNavigation } from "../Sidebars/roleNavigation";
import WorkspacePage from "../common/WorkspacePage";
import WorkspaceHeader from "../common/WorkspaceHeader";
import useRoleTheme from "../../theme/useRoleTheme";
import { Outlet } from "react-router-dom";
import PlacementSidebar from "../Sidebars/PlacementSidebar";
import MobileBottomDock from "../common/MobileBottomDock";
import { LayoutDashboard, Building2 } from "lucide-react";

/* ─── Dock config ─── */
const DOCK_ITEMS = [
  { label: "Dashboard", shortLabel: "Home", path: "/placement-officer/dashboard", icon: LayoutDashboard },
  { label: "Companies", path: "/placement-officer/company-database", icon: Building2 },
  { label: "Openings", path: "/placement-officer/job-openings", icon: LayoutDashboard },
];


const ACCENT = {
  activeBg: "bg-cyan-500/10",
  activeText: "text-cyan-400",
  dot: "bg-cyan-400",
  headerText: "text-cyan-400",
};

const PlacementLayout = () => {
  useRoleTheme("placement");
  return (
    <div className="role-shell flex min-h-screen bg-[#07111f] text-white relative">

      {/* ================= SIDEBAR ================= */}
      <PlacementSidebar />

      {/* ================= MAIN WRAPPER ================= */}
      <div className="relative flex-1 min-w-0 flex flex-col overflow-hidden">
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_top,rgba(14,165,233,0.08),transparent_34%),linear-gradient(180deg,#07111f_0%,#09131f_46%,#060b13_100%)]" />

        {/* ================= CONTENT AREA ================= */}
        <main className="relative z-10 flex-1 min-w-0 pb-20 md:pb-0">
          <WorkspaceHeader role="Placement Officer" basePath="/placement-officer" />
          <div className="mx-auto w-full max-w-[1600px] min-w-0 px-4 md:px-6 py-6">
            <WorkspacePage><Outlet /></WorkspacePage>
          </div>
        </main>

      </div>

      {/* ================= MOBILE DOCK ================= */}
      <MobileBottomDock
        dockItems={DOCK_ITEMS}
        drawerItems={getMobileNavigation("placement", DOCK_ITEMS)}
        accentClass={ACCENT}
        roleLabel="PlaCom Hub"
      />
    </div>
  );
};

export default PlacementLayout;
