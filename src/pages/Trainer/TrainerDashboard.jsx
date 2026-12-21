import MonthlyGoals from "../../features/employee-performance/MonthlyGoals";
import PageHeading from "../../components/common/PageHeading";
import React from 'react'
import Section1 from '../../components/Trainer/Dashboard/Section1'
import Section2 from '../../components/Trainer/Dashboard/Section2'
import Section4 from '../../components/Trainer/Dashboard/Section4'

const TrainerDashboard = () => {
  return (
    <div className='workspace-dashboard w-full min-w-0 max-w-full bg-transparent'>
        <PageHeading title="Training dashboard" eyebrow="Learning & delivery" description="Your training progress, daily activity, and candidate feedback in one place." />
      <MonthlyGoals fallbackUserId="USR-0003" />
        <Section1 />
        <Section2 />
        <Section4 />
    </div>
  )
}

export default TrainerDashboard
