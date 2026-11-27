import PageHeading from "../../components/common/PageHeading";
import React from 'react'
import { useLocation } from 'react-router-dom'
import Section1 from '../../components/PlacementPage/OpeningDashboard/Section1'
import { Link } from "react-router-dom"
import Section3 from '../../components/PlacementPage/OpeningDashboard/Section3'

const PlacementOpeningsDashboard = () => {
  const location = useLocation()
  const isTrackingMode = location.pathname.startsWith('/super-admin')

  return (
    <div className={isTrackingMode ? 'super-admin-placement-tracking' : ''}>
      <PageHeading title={isTrackingMode ? "Job Openings Tracking" : "Job Openings"} description="Review employer openings, eligibility and available vacancies." eyebrow="Placement management" />
      <Section1 trackingMode={isTrackingMode} />
      {!isTrackingMode && <Link to="/placement-officer/central-openings" className="inline-flex items-center gap-2 my-4 text-sm font-medium text-[var(--role-accent)] underline underline-offset-4">Explore Central Placement Openings →</Link>}
      <Section3 />
    </div>
  )
}

export default PlacementOpeningsDashboard
