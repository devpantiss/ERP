import { HeadingSymbol } from "../../components/common/PageHeading";
import { useId } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Award, BookOpen, Briefcase, CalendarCheck, BriefcaseBusiness, ChevronRight, FileText, MapPin, PackageCheck, ShieldCheck, Users } from "lucide-react";
import { selectProjectOverviewMetrics } from "../../stores/selectors/projectSelectors";
import { candidateRosterTabs } from "../candidate-roster/rosterTabs";
import "../../pages/Admin/projectDetailsDashboard.css";

const numberFormat = new Intl.NumberFormat("en-IN");
const rosterTabIcons = { enrollment: FileText, insurance: ShieldCheck, kit: PackageCheck, attendance: CalendarCheck, training: BookOpen, certification: Award, placements: Briefcase };
const rosterViews = candidateRosterTabs.map(({ key, label }) => [key, label, rosterTabIcons[key]]);

function formatNumber(value) {
  return numberFormat.format(value);
}

export function ProjectViewNavigation({ label, views, active, onSelect, secondary = false }) {
  return (
    <nav aria-label={label} className={secondary ? "project-section-nav project-section-nav--secondary" : "project-section-nav"}>
      {views.map(([id, title, Icon, to]) => {
        const label = <><Icon size={16} aria-hidden="true" /><span>{title}</span></>;
        return to ? <Link key={id} to={to}>{label}</Link> : (
          <button key={id} type="button" aria-pressed={id === active} onClick={() => onSelect(id)}>{label}</button>
        );
      })}
    </nav>
  );
}

export function ProjectRosterHeader({ summary, centers, centerId, batches, batchId, onCenterSelect, onBatchSelect }) {
  return (
    <div className="project-roster-header">
      <div>
        <h2 className="text-xl font-semibold text-[var(--details-text)]">Candidate Roster</h2>
        <p className="mt-1 text-sm text-[var(--details-muted)]">{summary}</p>
      </div>
      <div className="project-roster-controls">
        <label>
          <span>Center</span>
          <select value={centerId} aria-label="Roster center" onChange={(event) => onCenterSelect(event.target.value)}>
            {centers.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label>
          <span>Batch</span>
          <select value={batchId} aria-label="Roster batch" disabled={!batches.length} onChange={(event) => onBatchSelect(event.target.value)}>
            {!batches.length && <option value="">No batches</option>}
            {batches.map(({ id, label, size }) => <option key={id} value={id}>{label}{size != null && ` — ${formatNumber(size)} ${size === 1 ? "candidate" : "candidates"}`}</option>)}
          </select>
        </label>
      </div>
    </div>
  );
}

export function ProjectRosterNavigation({ active, onSelect, showAttendance = false }) {
  const views = showAttendance ? rosterViews : rosterViews.filter(([key]) => key !== "attendance");
  return <ProjectViewNavigation label="Candidate roster views" views={views} active={active} onSelect={onSelect} secondary />;
}

export function ProjectDirectoryHeading({ description }) {
  return (
    <header className="project-directory-heading workspace-heading">
      <HeadingSymbol />
      <div className="workspace-heading-copy">
        <p className="workspace-heading-eyebrow">Project portfolio</p>
        <h1 tabIndex={-1}>Project Details</h1>
        <p className="workspace-heading-description">{description}</p>
      </div>
    </header>
  );
}

export function ProjectDetailsHeading({ title, subtitle, status, backLabel, onBack }) {
  return (
    <header className="project-dashboard-heading profile-hero">
      <button type="button" onClick={onBack} className="project-dashboard-back">
        <ArrowLeft size={16} aria-hidden="true" />{backLabel}
      </button>
      <div className="project-dashboard-title">
        <h1 tabIndex={-1}>{title}</h1>
        {status && <span className="project-dashboard-status">{status === "CLOSED" ? "Closed" : status}</span>}
      </div>
      <p>{subtitle}</p>
    </header>
  );
}

export function ProjectOverviewCards({ projectId, centers, centerScoped = false }) {
  const { candidates, batches, placed, attendance } = selectProjectOverviewMetrics(projectId, centers);
  const cards = [
    { title: "Candidates", value: formatNumber(candidates), detail: centerScoped ? "Current center" : "Across project centers" },
    { title: "Batches", value: formatNumber(batches), detail: centerScoped ? "At this center" : "Across project centers" },
    { title: "Placed", value: formatNumber(placed), detail: "Offer received", tone: "positive" },
    { title: "Attendance", value: attendance === null ? "–" : `${attendance}%`, detail: attendance === null ? "Candidate attendance not tracked yet" : "Recorded candidate attendance" },
  ];
  return <ProjectMetricCards label={centerScoped ? "Center summary" : "Project summary"} cards={cards} />;
}

export function ProjectMetricCards({ label, cards }) {
  return (
    <dl className="project-overview-cards" aria-label={label}>
      {cards.map(({ title, value, detail, tone }) => (
        <div className="project-overview-card" key={title} data-tone={tone}>
          <dt>{title}</dt>
          <dd><strong>{typeof value === "number" ? formatNumber(value) : value}</strong>{detail && <span>{detail}</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ProjectDirectoryCards({ projects, onSelect }) {
  return <ul className="project-directory-grid" aria-label="Projects">
    {projects.map((project) => (
      <li key={project.id}>
        <DirectoryCard
          name={project.name}
          subtitle={project.fundingAgency}
          icon={BriefcaseBusiness}
          badge={(project.status || "Unknown").replaceAll("_", " ").toLowerCase().replace(/^./, (letter) => letter.toUpperCase())}
          positive={project.status?.toLowerCase() === "active"}
          action={`Open project ${project.name}`}
          onSelect={() => onSelect(project.id)}
          metrics={[
            [MapPin, `${formatNumber(project.centerCount)} ${project.centerCount === 1 ? "center" : "centers"}`],
            [Users, `${formatNumber(project.totalCandidates)} ${project.totalCandidates === 1 ? "candidate" : "candidates"}`],
          ]}
        />
      </li>
    ))}
  </ul>;
}

function DirectoryCard({ name, subtitle, icon: Icon, badge, positive, action, onSelect, metrics }) {
  const descriptionId = useId();
  return (
    <button
      type="button"
      className="project-directory-card"
      onClick={onSelect}
      aria-label={action}
      aria-describedby={`${descriptionId}-badge ${descriptionId}-subtitle ${descriptionId}-stats`}
    >
      <span className="project-directory-card-top">
        <span className="project-directory-card-icon crest-icon"><Icon size={20} aria-hidden="true" /></span>
        <span id={`${descriptionId}-badge`} className="project-directory-card-status" data-positive={positive || undefined}>{badge}</span>
      </span>
      <span className="project-directory-card-name">{name}</span>
      <span id={`${descriptionId}-subtitle`} className="project-directory-card-funder">{subtitle}</span>
      <span className="project-directory-card-footer">
        <span id={`${descriptionId}-stats`} className="project-directory-card-stats">
          {metrics.map(([MetricIcon, label]) => (
            <span key={label}><MetricIcon size={15} aria-hidden="true" /> {label}</span>
          ))}
        </span>
        <ChevronRight size={18} aria-hidden="true" className="project-directory-card-arrow" />
      </span>
    </button>
  );
}

export function CenterDirectory({ projectId, centers, onSelect }) {
  return (
    <section aria-labelledby="project-centers-heading">
      <h2 id="project-centers-heading" className="project-directory-heading text-xl font-semibold text-white">Centers</h2>
      {centers.length ? (
        <ul className="project-directory-grid" aria-label="Project centers">
          {centers.map((center) => {
            const { batches, candidates, attendance } = selectProjectOverviewMetrics(projectId, [center]);
            return (
              <li key={center.id}>
                <DirectoryCard
                  name={center.name}
                  subtitle={center.location}
                  icon={MapPin}
                  badge={attendance === null ? "Attendance not recorded" : `${attendance}% attendance`}
                  action={`Open center ${center.name}`}
                  onSelect={() => onSelect(center.id)}
                  metrics={[
                    [BookOpen, `${formatNumber(batches)} ${batches === 1 ? "batch" : "batches"}`],
                    [Users, `${formatNumber(candidates)} ${candidates === 1 ? "candidate" : "candidates"}`],
                  ]}
                />
              </li>
            );
          })}
        </ul>
      ) : <p className="project-dashboard-feedback">No centers are assigned to this project.</p>}
    </section>
  );
}
