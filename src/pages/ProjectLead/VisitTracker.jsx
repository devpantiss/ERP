import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { getRoleScopes, mockDb } from "../../mock-db";
import { useAuthStore } from "../../stores/authStore";
import { applyRoleScope } from "../../services/mockApiClient";
import { selectAdminProjectReports } from "../../stores/selectors/projectSelectors";
import PageHeading from "../../components/common/PageHeading";
import SlidePanel from "../../components/common/SlidePanel";
import VisitTable from "../Client/VisitTable";
import { CLIENT_ACCOUNTS } from "../Client/clientPortalData";
import { readVisitRequests, updateVisit } from "../Client/clientVisitSchedules";
import { readLeadWorkForEmployees } from "./projectLeadMonitoringModel";
import { WORKFLOWS } from "./projectLeadConfig";

const control = "min-w-0 rounded-lg border border-[var(--role-line)] bg-[var(--role-panel)] px-3 py-2 text-sm text-[var(--role-text)]";
const primary = "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[var(--role-primary)] px-4 py-2 text-sm text-[var(--role-on-primary)] disabled:opacity-50";

async function compressPhoto(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error("Choose JPG, PNG or WebP images up to 10 MB each.");
  }
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error("Could not open this photo. Choose a valid image."); });
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.8);
}

function VisitUpdate({ visit, superAdmin, onSave, onClose }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const confirming = visit.status === "Scheduled";
  const remaining = 6 - (visit.photos?.length || 0);
  const [complete, setComplete] = useState(visit.status === "Confirmed");
  const action = confirming ? "Confirm visit" : complete ? "Complete visit" : "Add photos";

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const files = Array.from(event.currentTarget.elements.photos?.files || []);
      if (files.length > remaining) throw new Error(`Choose at most ${remaining} more photos.`);
      const photos = [];
      for (const file of files) photos.push(await compressPhoto(file));
      onSave(confirming ? "Confirmed" : complete ? "Completed" : visit.status, photos);
    } catch (issue) {
      setError(issue.message);
      setSaving(false);
    }
  }

  return <SlidePanel open managedFocus portal title={action} onClose={() => { if (!saving) onClose(); }}>
    <form className="grid gap-5 text-sm" onSubmit={submit}>
      <div><strong>{visit.title}</strong><p>{mockDb.centers.byId[visit.centerId]?.name}</p>
        <p>{visit.date} {visit.time && `· ${visit.time} IST`}</p></div>
      {!superAdmin && remaining > 0 && <label className="grid gap-2">Visit photos
        <input type="file" name="photos" className={control} multiple accept="image/jpeg,image/png,image/webp" required={!confirming && !complete} />
        <small>Up to {remaining} images · JPG, PNG or WebP · 10 MB each. Photos are visible to the client.</small>
      </label>}
      {visit.status === "Confirmed" && remaining > 0 && <label className="flex items-center gap-2">
        <input type="checkbox" checked={complete} onChange={(event) => setComplete(event.target.checked)} />Mark visit as completed
      </label>}
      {error && <p role="alert">{error}</p>}
      <div className="flex justify-end gap-3">
        <button type="button" disabled={saving} onClick={onClose}>Cancel</button>
        <button className={primary} disabled={saving}>{saving ? "Saving…" : action}</button>
      </div>
    </form>
  </SlidePanel>;
}

function loadVisits(projects) {
  const leads = Object.values(mockDb.employees.byId).filter((employee) =>
    employee.roleIds?.some((id) => mockDb.roles.byId[id]?.code === "PROJECT_HEAD"));
  const { records, errors } = readLeadWorkForEmployees(mockDb, leads, projects);
  const accounts = [...CLIENT_ACCOUNTS];
  try {
    const generated = JSON.parse(localStorage.getItem("generatedClientAccounts") || "[]");
    accounts.push(...generated.filter((item) => item?.id && Array.isArray(item.projectIds)));
  } catch { errors.push("accounts"); }
  const requests = readVisitRequests(accounts, projects);
  const visits = [...requests.visits, ...records.filter((item) => item.kind === "visits")]
    .filter((item) => WORKFLOWS.visits.statuses.includes(item.status) && Number.isFinite(Date.parse(item.date)))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time || "").localeCompare(b.time || ""));
  return { visits, unavailable: Boolean(errors.length || requests.errors.length) };
}

export default function VisitTracker({ superAdmin = false, onEdit, savedNotice }) {
  const session = useAuthStore((state) => state.currentUser);
  const user = session || mockDb.users.byId[superAdmin ? "USR-0001" : "USR-0002"];
  if (!getRoleScopes(user, mockDb).roleCodes.includes(superAdmin ? "SUPER_ADMIN" : "PROJECT_HEAD")) {
    return <p role="alert">Sign in with the appropriate staff account to manage visits.</p>;
  }
  return <VisitRegister key={user.id} user={user} superAdmin={superAdmin} onEdit={onEdit} savedNotice={savedNotice} />;
}

function VisitRegister({ user, superAdmin, onEdit, savedNotice }) {
  const [projectId, setProjectId] = useState("");
  const [centerId, setCenterId] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");
  const projects = useMemo(() =>
    selectAdminProjectReports(applyRoleScope("projects", Object.values(mockDb.projects.byId), user)), [user]);
  const [{ visits, unavailable }, refresh] = useState(() => loadVisits(projects));
  useEffect(() => {
    const update = () => refresh(loadVisits(projects));
    window.addEventListener("storage", update);
    window.addEventListener("pantiss-project-lead-update", update);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener("pantiss-project-lead-update", update);
    };
  }, [projects]);
  const centers = projects.filter((item) => !projectId || item.id === projectId).flatMap((item) => item.centers);
  const visible = visits.filter((visit) => (!projectId || visit.projectId === projectId) &&
    (!centerId || visit.centerId === centerId) && (!status || visit.status === status) &&
    [visit.title, visit.contact, visit.notes].join(" ").toLowerCase().includes(search.trim().toLowerCase()));

  function save(nextStatus, photos) {
    updateVisit({ visit: selected, projects, userId: user.id, superAdmin, status: nextStatus, photos });
    window.dispatchEvent(new Event("pantiss-project-lead-update"));
    setNotice("Visit updated in client history.");
    setSelected(null);
  }

  function actions(visit) {
    const canUpdate = visit.status === "Scheduled" || (!superAdmin &&
      (visit.status === "Confirmed" || (visit.status === "Completed" && (visit.photos?.length || 0) < 6)));
    return <div className="flex flex-wrap items-center gap-3">
      {canUpdate && <button type="button" className={primary} onClick={() => setSelected(visit)}>
        {visit.status === "Scheduled" ? "Confirm visit" : visit.status === "Completed" ? "Add photos" : "Update visit"}
      </button>}
      {!superAdmin && visit.ownerId === user.id
        ? <button type="button" onClick={() => { setNotice(""); onEdit(visit); }}>Edit</button>
        : !canUpdate && <span className="text-[var(--role-muted)]">—</span>}
    </div>;
  }

  return <>
    <PageHeading title="Client Visit Tracking" eyebrow={superAdmin ? "Program oversight" : "Quality & reporting"}
      description={superAdmin ? "Confirm client schedules and review visit photos by project and center." : "Confirm client schedules, record completed visits and share photos."}>
      {!superAdmin && <button type="button" className={primary} disabled={!projects.some((project) => project.centers.length)} onClick={() => { setNotice(""); onEdit(); }}><Plus size={16} />Schedule visit</button>}
    </PageHeading>
    <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <input type="search" className={control} aria-label="Search visits" placeholder="Search client or contact" value={search} onChange={(event) => setSearch(event.target.value)} />
      <select className={control} aria-label="Filter by project" value={projectId} onChange={(event) => { setProjectId(event.target.value); setCenterId(""); }}>
        <option value="">All projects</option>{projects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <select className={control} aria-label="Filter by center" value={centerId} onChange={(event) => setCenterId(event.target.value)}>
        <option value="">All centers</option>{centers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <select className={control} aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="">All statuses</option>{WORKFLOWS.visits.statuses.map((item) => <option key={item}>{item}</option>)}
      </select>
    </div>
    {unavailable && <p role="alert">Some visit records could not be loaded.</p>}
    <VisitTable heading="Client visits" projects={projects} items={visible} actions={actions}
      empty={visits.length ? "No visits match these filters." : "No client visits scheduled for these projects."} />
    <p className="mt-4 text-sm text-[var(--role-muted)]" role="status">{notice || savedNotice || "Visits and photos are saved in this browser."}</p>
    {selected && <VisitUpdate visit={selected} superAdmin={superAdmin} onClose={() => setSelected(null)} onSave={save} />}
  </>;
}
