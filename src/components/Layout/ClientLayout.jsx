import { Outlet } from "react-router-dom";
import { LogOut } from "lucide-react";
import GroupedRoleSidebar from "../Sidebars/GroupedRoleSidebar";
import { CLIENT_DOCK_ITEMS, getMobileNavigation } from "../Sidebars/roleNavigation";
import WorkspaceHeader from "../common/WorkspaceHeader";
import WorkspacePage from "../common/WorkspacePage";
import MobileBottomDock from "../common/MobileBottomDock";
import useRoleTheme from "../../theme/useRoleTheme";
import { getStoredClient } from "../../pages/Client/clientPortalData";
import "../../pages/Client/clientPortal.css";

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
          <div className="client-workspace-content max-w-[1600px] mx-auto px-4 md:px-6 py-6">
            <WorkspacePage><Outlet /></WorkspacePage>
          </div>
        </main>
      </div>
      <MobileBottomDock dockItems={CLIENT_DOCK_ITEMS} drawerItems={[...getMobileNavigation("client", CLIENT_DOCK_ITEMS), { heading: "Account" }, { label: "Client Login", path: "/client-login", icon: LogOut }]} accentClass={ACCENT} roleLabel={`${client.name} Portal`} logoutPath="/client-login" onLogout={() => localStorage.removeItem("clientSession")} />
    </div>
  );
}
