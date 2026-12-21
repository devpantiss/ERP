import MonthlyGoals from "../../features/employee-performance/MonthlyGoals";
import PageHeading from "../../components/common/PageHeading";
import React from 'react'
import Section1 from '../../components/Mobilizer/Dashboard/Section1'
import Section2 from '../../components/Mobilizer/Dashboard/Section2'
// import Section4 from '../../components/Mobilizer/Dashboard/Section4'

const MobilizerDashboard = () => {
  return (
    <div className='workspace-dashboard bg-transparent'>
        <PageHeading title="Mobilization dashboard" eyebrow="Outreach & enrollment" description="Track community outreach, candidate enrollment, and your daily activity." />
      <MonthlyGoals fallbackUserId="USR-0004" />
        <Section1 
          mobilized={1240}
          drives={86}
          enrolled={420}
          revenuePerCandidate={1500}
        />

        <Section2 />
        {/* <Section4 /> */}
    </div>
  )
}

export default MobilizerDashboard
