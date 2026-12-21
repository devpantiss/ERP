import { useEffect, useState } from "react";
import { mockDb } from "../../mock-db";
import SlidePanel from "../../components/common/SlidePanel";
import { getEmployeeName } from "../../stores/selectors/employeeSelectors";
import { readPhotos, reviewBatches, sessions, trainingDay } from "./sessionPhotos";
import SessionPhoto from "./SessionPhoto";

export default function DailyPhotos({ projectId, centers, user, initialBatch }) {
  const batches = reviewBatches(user, projectId, centers);
  const [batchId, setBatchId] = useState(initialBatch);
  const batch = batches.find(item => item.id === batchId) || batches[0];
  const [date, setDate] = useState(trainingDay);
  const [result, setResult] = useState(null);
  const rows = result?.batch === batch && result?.date === date ? result.rows : null;
  const [error, setError] = useState(false);
  const [preview, setPreview] = useState(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (!batch || !date) return;
    let active = true;
    setResult(null);
    setError(false);
    readPhotos(batch, date).then(data => {
      if (active) setResult({ batch, date, rows: data });
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [batch, date, refresh]);

  return <section className="enterprise-project-shell rounded-3xl border border-white/10 p-5">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h3 className="text-xl font-semibold">Daily class photos</h3>
        <p className="mt-1 text-sm text-[var(--details-muted)]">Review each session by batch and date. Attendance selfies are excluded.</p>
      </div>
      <button className="rounded-lg border border-current px-3 py-2 text-sm" onClick={() => setRefresh(n => n + 1)}>Refresh</button>
    </div>
    {!batch ? <p className="mt-5">No batches available for this project.</p> : <>
      <div className="my-5 grid gap-4 sm:grid-cols-[1fr_12rem]">
        <label className="min-w-0 text-sm">Batch
          <select className="mt-1 block w-full rounded-lg border border-slate-500 bg-transparent p-3" value={batch.id} onChange={e => setBatchId(e.target.value)}>
            {batches.map(item => <option key={item.id} value={item.id}>{item.code} · {item.trade} · {mockDb.centers.byId[item.centerId]?.name}</option>)}
          </select>
        </label>
        <label className="text-sm">Training date
          <input type="date" className="mt-1 block w-full rounded-lg border border-slate-500 bg-transparent p-3" value={date} max={trainingDay()} onChange={e => setDate(e.target.value)} />
        </label>
      </div>
      {!date ? <p>Choose a training date.</p> : error ? <p role="alert">Could not load photos. Check browser storage and refresh.</p> :
        !rows ? <p role="status">Loading photos…</p> : <>
          <p role="status" className="mb-3 text-sm">{rows.reduce((n, row) => n + row.files.length, 0)} photos · {new Set(rows.map(r => r.sessionKey)).size} of {sessions.length} sessions submitted</p>
          <div className="grid gap-4 lg:grid-cols-3">
            {sessions.map(session => {
              const submissions = rows.filter(row => row.sessionKey === session.key);
              return <article key={session.key} className="rounded-2xl border border-slate-500/40 p-4">
                <h4 className="font-semibold">{session.category} <span className="ml-1 text-sm font-normal text-[var(--details-muted)]">{session.label}</span></h4>
                {!submissions.length && <p className="mt-4 rounded-xl border border-dashed border-slate-500/50 p-6 text-center text-sm">No photos submitted</p>}
                {submissions.map(row => <div key={row.employeeId}>
                  <p className="my-3 text-xs">{getEmployeeName(mockDb.employees.byId[row.employeeId])} · {row.time}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {row.files.map((file, i) => {
                      const alt = `${session.category} · ${session.label} · Photo ${i + 1}`;
                      return <button key={i} className="overflow-hidden rounded-lg first:col-span-2 focus-visible:ring-2" onClick={() => setPreview({ file, alt })}>
                        <SessionPhoto file={file} alt={alt} className="aspect-video w-full object-cover" />
                      </button>;
                    })}
                  </div>
                </div>)}
              </article>;
            })}
          </div>
        </>}
    </>}
    <SlidePanel portal managedFocus open={!!preview} onClose={() => setPreview(null)} title={preview?.alt} width="3xl">
      {preview && <SessionPhoto {...preview} className="max-h-[80vh] w-full object-contain" />}
    </SlidePanel>
  </section>;
}
