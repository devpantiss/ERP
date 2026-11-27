import { Outlet } from "react-router-dom";
import { FileText, FolderKanban, LayoutDashboard, LogOut, PlayCircle, Radio } from "lucide-react";
import GroupedRoleSidebar from "../Sidebars/GroupedRoleSidebar";
import { getMobileNavigation } from "../Sidebars/roleNavigation";
import WorkspaceHeader from "../common/WorkspaceHeader";
import WorkspacePage from "../common/WorkspacePage";
import MobileBottomDock from "../common/MobileBottomDock";
import useRoleTheme from "../../theme/useRoleTheme";
import { getStoredClient } from "../../pages/Client/clientPortalData";
import "../../pages/Client/clientPortal.css";

const NAV_ITEMS = [
  { label: "Dashboard", shortLabel: "Home", path: "/client/dashboard", icon: LayoutDashboard },
  { label: "Projects", path: "/client/projects", icon: FolderKanban },
  { label: "Reports", path: "/client/reports", icon: FileText },
  { label: "Success Story", shortLabel: "Story", path: "/client/success-story", icon: PlayCircle },
  { label: "Live Feed", shortLabel: "Live", path: "/client/live-feed", icon: Radio },
];
const ACCENT = { activeBg: "client-mobile-active-bg", activeText: "client-mobile-active-text", dot: "client-mobile-dot", headerText: "client-mobile-active-text" };

export default function ClientLayout() {
  useRoleTheme("client");
  const client = getStoredClient();
  return (
    <div className="role-shell client-portal flex min-h-screen relative">
      <GroupedRoleSidebar role="client" title="Client Portal" logoutPath="/client-login" onLogout={() => localStorage.removeItem("clientSession")} />
      <div className="relative flex-1 min-w-0 flex flex-col">
        <main className="relative z-10 flex-1 min-w-0 pb-24 md:pb-0">
          <WorkspaceHeader role="Client" basePath="/client" />
          <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-6">
            <WorkspacePage><Outlet /></WorkspacePage>
          </div>
        </main>
      </div>
      <MobileBottomDock dockItems={NAV_ITEMS.slice(0, 3)} drawerItems={[...getMobileNavigation("client", NAV_ITEMS.slice(0, 3)), { heading: "Account" }, { label: "Client Login", path: "/client-login", icon: LogOut }]} accentClass={ACCENT} roleLabel={`${client.name} Portal`} logoutPath="/client-login" onLogout={() => localStorage.removeItem("clientSession")} />
    </div>
  );
}
