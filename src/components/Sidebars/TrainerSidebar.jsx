import { memo } from "react";
import GroupedRoleSidebar from "./GroupedRoleSidebar";

function TrainerSidebar() {
  return <GroupedRoleSidebar role="trainer" title="Teach Hub" />;
}

export default memo(TrainerSidebar);
