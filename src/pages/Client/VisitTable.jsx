import { useState } from "react";
import "./visitTable.css";
import SlidePanel from "../../components/common/SlidePanel";

const dateLabel = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" });

function VisitPhotos({ photos }) {
  const [active, setActive] = useState(null);
  if (!photos?.length) return <span className="text-[var(--role-muted)]">—</span>;
  return <>
    <button type="button" className="inline-flex items-center gap-2 text-[var(--role-accent)]" onClick={() => setActive(0)}>
      <img className="size-10 rounded-lg object-cover" src={photos[0]} alt="" loading="lazy" />
      {photos.length} {photos.length === 1 ? "photo" : "photos"}
    </button>
    {active !== null && <SlidePanel open managedFocus portal width="2xl" title="Visit photos" onClose={() => setActive(null)}>
      <img className="max-h-[60vh] w-full rounded-xl object-contain" src={photos[active]} alt={`Visit photo ${active + 1} of ${photos.length}`} />
      <div className="mt-4 flex flex-wrap gap-3">
        {photos.map((src, index) => <button key={index} type="button" aria-pressed={active === index}
          className="rounded-lg aria-pressed:ring-2 aria-pressed:ring-[var(--role-accent)]" onClick={() => setActive(index)}>
          <img src={src} alt={`Show visit photo ${index + 1}`} className="size-16 rounded-lg object-cover" />
        </button>)}
      </div>
    </SlidePanel>}
  </>;
}

export default function VisitTable({ heading, items, projects, actions, empty }) {
  const columns = [...(actions ? ["Client"] : []), "Project and center", "Date and time (IST)", "Status", "Photos", ...(actions ? ["Actions"] : [])];
  return <section aria-label={heading} className="min-w-0 overflow-hidden rounded-2xl border border-[var(--role-line)] bg-[var(--role-panel)] text-[var(--role-text)]">
    <h2 className="px-5 py-4 font-semibold">{heading} <span className="ml-1 text-sm text-[var(--role-muted)]">{items.length}</span></h2>
    {items.length ? <div className="visit-register overflow-x-auto">
      <table aria-label={heading} className="w-full text-left text-sm [&_td]:px-5 [&_td]:py-4">
        <thead className="bg-[var(--role-surface)] text-xs text-[var(--role-muted)]"><tr>
          {columns.map((column) => <th scope="col" className="whitespace-nowrap px-5 py-3 font-medium" key={column}>{column}</th>)}
        </tr></thead>
        <tbody>{items.map((visit) => {
          const project = projects.find((item) => item.id === visit.projectId);
          const center = project?.centers.find((item) => item.id === visit.centerId);
          return <tr key={visit.monitoringId || `${visit.clientId}:${visit.id}`} className="border-t border-[var(--role-line)]">
            {actions && <td data-label="Client"><div>
              {visit.title}<div className="text-xs text-[var(--role-muted)]">{visit.contact}</div>
              {(visit.notes || visit.purpose || visit.attachment) && <details className="mt-1 text-xs">
                <summary className="cursor-pointer text-[var(--role-accent)]">Visit details</summary>
                <p>{visit.purpose}</p><p>{visit.notes}</p>
                {visit.attachment && <a className="underline" href={visit.attachment.url} download={visit.attachment.name}>{visit.attachment.name}</a>}
              </details>}
            </div></td>}
            <td data-label="Project and center" className="min-w-48">{center?.name}{visit.demo && <small className="ml-2 text-[var(--role-muted)]">Demo</small>}<div className="mt-1 text-xs text-[var(--role-muted)]">{project?.name}</div></td>
            <td data-label="Date and time (IST)" className="whitespace-nowrap tabular-nums"><time dateTime={visit.date}>{dateLabel.format(new Date(visit.date))}</time>
              {visit.time && <div className="text-[var(--role-muted)]">{visit.time}</div>}</td>
            <td data-label="Status"><span className="rounded-full border border-[var(--role-line)] bg-[var(--role-surface)] px-2.5 py-1 text-xs">{visit.status}</span></td>
            <td data-label="Photos" className="whitespace-nowrap"><VisitPhotos photos={visit.photos} /></td>
            {actions && <td data-label="Actions">{actions(visit)}</td>}
          </tr>;
        })}</tbody>
      </table>
    </div> : <p className="px-5 pb-5 text-sm text-[var(--role-muted)]">{empty}</p>}
  </section>;
}
