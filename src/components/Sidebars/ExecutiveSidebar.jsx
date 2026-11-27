import { memo } from "react";
import GroupedRoleSidebar from "./GroupedRoleSidebar";

function ExecutiveSidebar() {
  return <GroupedRoleSidebar role="executive" title="Executive Console" />;
}

export default memo(ExecutiveSidebar);
