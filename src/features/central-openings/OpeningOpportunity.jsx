import { ArrowUpRight, Building2, ChevronDown, GraduationCap, MapPin, Users } from "lucide-react";

export default function OpeningOpportunity({ opening }) {
  const initials = opening.company.split(/\s+/).slice(0, 2).map((word) => word[0]).join("");

  return (
    <article className="opening-opportunity" aria-label={`${opening.role} at ${opening.company}`}>
      <div className="opening-employer">
        <span className="opening-monogram" aria-hidden="true">{initials}</span>
        <div className="opening-employer-name"><span>{opening.company}</span><span className="opening-status"><i /> Hiring now</span></div>
        {opening.isDemo && <span className="opening-sample">Sample</span>}
      </div>
      <h3>{opening.role}</h3>
      <p className="opening-location"><MapPin size={13} aria-hidden="true" />{[opening.district, opening.state, opening.country !== "India" && opening.country].filter(Boolean).join(", ")}</p>
      <div className="opening-offer">
        <div><span className="opening-offer-label">Monthly salary{opening.country !== "India" ? " · INR equivalent" : ""}</span><strong>{opening.salary ? `₹${opening.salary.toLocaleString("en-IN")}` : "Not specified"}</strong></div>
        <span className="opening-positions"><Users size={13} aria-hidden="true" /><strong>{opening.vacancies}</strong> positions</span>
      </div>
      <details className="opening-requirements">
        <summary><span>View requirements <ArrowUpRight size={14} aria-hidden="true" /></span><ChevronDown size={15} className="opening-disclosure" aria-hidden="true" /></summary>
        <div className="opening-requirement-body">
          <p><GraduationCap size={15} aria-hidden="true" /><span>{opening.eligibility}</span></p>
          <p><Building2 size={15} aria-hidden="true" /><span>{opening.project}</span></p>
          <p className="opening-description">{opening.description}</p>
        </div>
      </details>
    </article>
  );
}
