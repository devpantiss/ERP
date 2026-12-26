import QuarterlyPerformance from "../../features/employee-performance/QuarterlyPerformance";
import PageHeading from "../../components/common/PageHeading";
import React, { useState } from "react";
import PerformanceOverview from "../../features/employee-performance/PerformanceOverview";
import Section2 from "../../components/PlacementPage/PlacementDashboard/Section2";
import Section4 from "../../components/PlacementPage/PlacementDashboard/Section4";

const projects = [
  "Shaksham Sundargarh",
  "DMF Jajpur",
  "DMF Kalahandi",
  "DMF Keonjhar",
];

const PlacementDashboard = () => {
  const [selectedProject, setSelectedProject] = useState(projects[0]);

  return (
    <div className="workspace-dashboard space-y-6">

      <PageHeading title="Placement Dashboard" eyebrow="Careers & opportunities" description="Monitor placement outcomes, employer activity, and candidate progress.">
        <label className="workspace-project-filter"><span>Current project</span>
        <select
          value={selectedProject}
          onChange={(e) => setSelectedProject(e.target.value)}
          className="bg-transparent border border-cyan-400 text-white/90 px-4 py-2 rounded-md"
        >
          {projects.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        </label>
      </PageHeading>

      <QuarterlyPerformance role="placement" project={selectedProject} fallbackUserId="USR-0005" />
      {/* Sections */}
      <PerformanceOverview role="placement" fallbackUserId="USR-0005" project={selectedProject} />
      <Section2 project={selectedProject} />
      <Section4 project={selectedProject} />

    </div>
  );
};

export default PlacementDashboard;
