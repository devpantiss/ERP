import QuarterlyPerformance from "../../features/employee-performance/QuarterlyPerformance";
import PageHeading from "../../components/common/PageHeading";
import EmployeeLeaderboard from "../../features/leaderboard/EmployeeLeaderboard";
import OperationalAlerts from "../../components/monitoring/OperationalAlerts";
import { useEffect, useMemo, useState } from "react";
import PerformanceOverview from "../../features/employee-performance/PerformanceOverview";
import OverviewProjects from "../../features/employee-performance/OverviewProjects";
import Section2 from "../../components/Admin/Dashboard/Section2";
import Section3 from "../../components/Admin/Dashboard/Section3";
import { useEmployeeStore } from "../../stores/employeeStore";
import { useProjectStore } from "../../stores/projectStore";
import { selectAdminDashboardData } from "../../stores/selectors/projectSelectors";

import { useAuthStore } from "../../stores/authStore";
import { mockDb } from "../../mock-db";

const AdminDashboard = ({ level = "project" }) => {
  const isCenter = level === "center";
  const [centerId, setCenterId] = useState("");
  const [alertProjectId, setAlertProjectId] = useState("");
  const session = useAuthStore((state) => state.currentUser);
  const currentUser = session || mockDb.users.byId[isCenter ? "USR-0007" : "USR-0002"];
  const projectRecords = useProjectStore((state) => state.records);
  const fetchProjects = useProjectStore((state) => state.fetchAll);
  const employeeRecords = useEmployeeStore((state) => state.records);
  const fetchEmployees = useEmployeeStore((state) => state.fetchAll);
  const dashboardData = useMemo(
    () => selectAdminDashboardData(projectRecords, employeeRecords, currentUser),
    [employeeRecords, projectRecords, currentUser]
  );

  const { centers } = dashboardData;
  const index = centers.findIndex(item => item.id === centerId);
  const center = !isCenter && index >= 0 ? { ...centers[index], index, count: centers.length } : undefined;
  const centerProject = center && dashboardData.projects.find(project => project.id === center.projectId);
  const overviewProjects = centerProject
    ? [{ project: centerProject.name, center: center.name, status: centerProject.status }]
    : dashboardData.projectCards;
  const alertProject = dashboardData.projects.find((project) => project.id === alertProjectId) || dashboardData.projects[0];

  useEffect(() => {
    fetchProjects();
    fetchEmployees();
  }, [fetchEmployees, fetchProjects]);

  return (
    <div className="workspace-dashboard w-full min-w-0 max-w-full bg-transparent space-y-0">
      <PageHeading
        title={isCenter ? "Center Incharge Dashboard" : "Project Head Dashboard"}
        eyebrow={isCenter ? "Center operations" : "Project operations"}
        description={isCenter ? "Monitor your center’s team, admissions, training and delivery progress." : "Monitor your assigned projects, center teams, admissions and delivery progress."}
      />
      <QuarterlyPerformance role={level} fallbackUserId={isCenter ? "USR-0007" : "USR-0002"} />
      {isCenter && <OperationalAlerts level="center" compact />}
      <PerformanceOverview role={level} fallbackUserId={isCenter ? "USR-0007" : "USR-0002"}
        center={center} centerControl={!isCenter && (
          <select aria-label="Performance center" className="performance-center-select"
            value={center?.id || ""} onChange={event => setCenterId(event.target.value)}>
            <option value="">Overall · All centers</option>
            {centers.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        )}>
        <OverviewProjects projects={overviewProjects} />
      </PerformanceOverview>
      {!isCenter && alertProject && <div className="my-6 space-y-4">
        {dashboardData.projects.length > 1 && <div className="lead-workspace"><label>Monitoring project <select aria-label="Monitoring project" value={alertProject.id} onChange={(event) => setAlertProjectId(event.target.value)}>{dashboardData.projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label></div>}
        <div className="dashboard-monitoring-row">
          <OperationalAlerts level="project" dashboard projectId={alertProject.id} />
          <EmployeeLeaderboard level="project" projectId={alertProject.id} />
        </div>
      </div>}
      <Section2 roleData={dashboardData.roleData} recentActivity={dashboardData.recentActivity} />
      <Section3 projects={dashboardData.projects} heading={isCenter ? "Center Status Overview" : "Project Status Overview"} />
    </div>
  );
};

export default AdminDashboard;
