import QuarterlyPerformance from "../../features/employee-performance/QuarterlyPerformance";
import PageHeading from "../../components/common/PageHeading";
import React from 'react'
import MobilizerOverview from '../../components/Mobilizer/Dashboard/Section1'
import Section2 from '../../components/Mobilizer/Dashboard/Section2'
// import Section4 from '../../components/Mobilizer/Dashboard/Section4'

const MobilizerDashboard = () => {
  return (
    <div className='workspace-dashboard bg-transparent'>
        <PageHeading title="Mobilization dashboard" eyebrow="Outreach & enrollment" description="Track community outreach, candidate enrollment, and your daily activity." />
      <QuarterlyPerformance role="mobilizer" fallbackUserId="USR-0004" />
        <MobilizerOverview />

        <Section2 />
        {/* <Section4 /> */}
    </div>
  )
}

export default MobilizerDashboard
