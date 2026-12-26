import QuarterlyPerformance from "../../features/employee-performance/QuarterlyPerformance";
import PageHeading from "../../components/common/PageHeading";
import React from 'react'
import PerformanceOverview from "../../features/employee-performance/PerformanceOverview";
import OverviewProjects from "../../features/employee-performance/OverviewProjects";
import Section2 from '../../components/Trainer/Dashboard/Section2'
import Section4 from '../../components/Trainer/Dashboard/Section4'

const TrainerDashboard = () => {
  return (
    <div className='workspace-dashboard w-full min-w-0 max-w-full bg-transparent'>
        <PageHeading title="Training dashboard" eyebrow="Learning & delivery" description="Your training progress, daily activity, and candidate feedback in one place." />
      <QuarterlyPerformance role="trainer" fallbackUserId="USR-0003" />
        <PerformanceOverview role="trainer" fallbackUserId="USR-0003">
          <OverviewProjects trainer />
        </PerformanceOverview>
        <Section2 />
        <Section4 />
    </div>
  )
}

export default TrainerDashboard
