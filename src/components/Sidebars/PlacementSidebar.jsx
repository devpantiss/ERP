import { memo } from "react";
import GroupedRoleSidebar from "./GroupedRoleSidebar";

function PlacementSidebar() {
  return <GroupedRoleSidebar role="placement" title="Placement Console" />;
}

export default memo(PlacementSidebar);
