import GroupedRoleSidebar from "./GroupedRoleSidebar";

export default function AdminSidebar({ role = "project" }) {
  return <GroupedRoleSidebar role={role === "center" ? "center" : "project"} title={role === "center" ? "Center Incharge" : "Project Head"} />;
}
