import { Building2, MapPin } from "lucide-react";

const FALLBACK_PROJECT_CARDS = [
  {
    project: "PMKVY 4.0",
    center: "Pantiss Skill Resort, Angul",
    status: "Active",
  },
  {
    project: "CSR – Tata Steel",
    center: "Jajpur Training Center",
    status: "Ongoing",
  },
  {
    project: "DDUGKY",
    center: "Kalahandi Center",
    status: "Active",
  },
  {
    project: "State Skill Mission",
    center: "Jharsuguda Campus",
    status: "Ongoing",
  },
  {
    project: "Shaksham Sundargarh",
    center: "Sundargarh Skill Center",
    status: "Active",
  },
  {
    project: "DMF Keonjhar",
    center: "Keonjhar Training Hub",
    status: "Ongoing",
  },
];

export default function OverviewProjects({ projects, trainer = false }) {
  const cards = projects?.length ? projects : trainer ? FALLBACK_PROJECT_CARDS.slice(0, 4) : FALLBACK_PROJECT_CARDS;
  return (
    <div className="mb-6">
      <ProjectTicker>
        {[...cards, ...cards].map((item, i) => (
          <ProjectCard key={`${item.project}-${i}`} data={item} />
        ))}
      </ProjectTicker>
    </div>
  );
}

function ProjectTicker({ children }) {
  return (
    <div className="dashboard-project-ticker overflow-hidden">
      <div className="dashboard-project-ticker-track flex w-max items-stretch">
        {children}
      </div>
    </div>
  );
}

/* ===================== PROJECT CARD ===================== */

function ProjectCard({ data }) {
  return (
    <div className="mx-3 min-w-[280px] bg-(--role-panel) border border-(--role-line) rounded-xl p-4 flex flex-col gap-2 hover:border-(--role-accent) transition">

      <div className="flex items-center justify-between">

        <div className="flex items-center gap-2 text-(--role-accent)">
          <Building2 size={16} />
          <span className="text-sm font-medium">
            {data.project}
          </span>
        </div>

        <span className="text-xs px-2 py-0.5 rounded-full bg-(--role-soft) text-(--role-accent)">
          {data.status}
        </span>

      </div>

      <div className="flex items-center gap-2 text-xs text-(--role-muted)">
        <MapPin size={14} />
        {data.center}
      </div>

    </div>
  );
}
