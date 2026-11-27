import { memo } from "react";
import GroupedRoleSidebar from "./GroupedRoleSidebar";

function SuperAdminSidebar() {
  return <GroupedRoleSidebar role="vertical" title="Super Admin" />;
}

export default memo(SuperAdminSidebar);
