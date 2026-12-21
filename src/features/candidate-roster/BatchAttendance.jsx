import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Clock3, FlaskConical, MinusCircle, RefreshCw, Search, Users } from "lucide-react";
import { attendanceChannel, attendanceForDay, cumulativeAttendance, localDay, rosterAttendance, sessions } from "../../lms/services/attendance";
import { reviewBatches } from "../project-details/sessionPhotos";
import { batchStudents } from "../student-access/accessModel";
import { sampleAttendance, sampleStart } from "./attendanceSample";

const clock = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const time = value => value ? clock.format(new Date(value)) : "—";

function DayStatus({ record }) {
  if (!record) return <span className="attendance-pill"><MinusCircle />No check-in</span>;
  if (record.status === "DAILY_CHECK_IN") return <span className="attendance-pill"><Clock3 />Checked in · {time(record.legacyCheckedInAt)}</span>;
  const completed = record.sessions.filter(session => session.checkedOutAt).length;
  const current = record.sessions.findIndex(session => session.checkedInAt && !session.checkedOutAt);
  const full = record.status === "COMPLETE";
  return <span className="attendance-pill" data-tone={full ? "positive" : "partial"}>
    {full ? <CheckCircle2 /> : <Clock3 />}
    {current >= 0 ? `Session ${current + 1} in progress` : `${completed}/${sessions.length} complete`}
  </span>;
}

function Score({ percent }) {
  if (percent == null) return <span className="text-[var(--details-muted)]">No data</span>;
  return <div className="attendance-score">
    <strong>{percent}%</strong>
    <span aria-hidden="true"><span style={{ width: percent + "%" }} /></span>
  </div>;
}

function AttendanceSummary({ rows, cumulative }) {
  const completed = rows.filter(row => row.record?.status === "COMPLETE").length;
  const checkedIn = rows.filter(row => row.record).length;
  const scored = rows.filter(row => row.score?.percent != null);
  const average = scored.length ? scored.reduce((sum, row) => sum + row.score.percent, 0) / scored.length : null;
  const metrics = cumulative ? [
    ["Students", rows.length, Users],
    ["Average score", average == null ? "—" : average.toFixed(1) + "%", Clock3],
    ["Full attendance", scored.filter(row => row.score.completed === row.score.possible).length, CheckCircle2],
    ["No data", rows.length - scored.length, MinusCircle],
  ] : [
    ["Students", rows.length, Users],
    ["Checked in", checkedIn, Clock3],
    ["Completed day", completed, CheckCircle2],
    ["No check-in", rows.length - checkedIn, MinusCircle],
  ];
  return <dl className="attendance-metrics" role="status">
    {metrics.map(([label, value, Icon]) => <div key={label}>
      <dt><Icon size={16} aria-hidden="true" />{label}</dt><dd>{value}</dd>
    </div>)}
  </dl>;
}

function SessionTimes({ entry }) {
  if (!entry?.checkedInAt) return <span className="text-[var(--details-muted)]">—</span>;
  return <span className="attendance-times">
    {time(entry.checkedInAt)} <ArrowRight aria-label="to" size={13} /> {time(entry.checkedOutAt)}
  </span>;
}

function AttendanceTable({ rows, date, cumulative }) {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const visible = rows.filter(row => (row.name + " " + row.code).toLowerCase().includes(term));
  return <>
    <AttendanceSummary rows={rows} cumulative={cumulative} />
    <div className="attendance-tools">
      <label><Search aria-hidden="true" size={16} /><input className="pl-9" type="search" aria-label="Search attendance by name or ID"
        placeholder="Search name or ID" value={query} onChange={event => setQuery(event.target.value)} /></label>
      {term ? <span role="status">{visible.length} of {rows.length} students</span> : cumulative ?
        <details><summary>How scores work</summary>
          Completed sessions divided by batch sessions since enrollment. A session counts once any student punches out. One or more completed sessions count as a day attended.
        </details> : <span>Session times show punch-in and punch-out</span>}
    </div>
    {!visible.length ? <p className="py-5">No matching students. Try another name or ID.</p> :
    <div className="attendance-scroll" role="region" aria-label={cumulative ? "Cumulative attendance" : "Daily attendance"} tabIndex={0}>
      <table className="roster-attendance w-full whitespace-nowrap text-left text-sm tabular-nums">
        <caption className="sr-only">{cumulative ? `Cumulative attendance through ${date}` : `Daily attendance for ${date}. Session times show punch-in and punch-out.`}</caption>
        <thead><tr>
          <th scope="col">Candidate</th>
          {cumulative ? <>
            <th scope="col">Attendance score</th>
            <th scope="col">Completed / Held</th>
            <th scope="col">Days attended</th>
          </> : <>
            <th scope="col">Daily status</th>
            {sessions.map(({ key, title, hours }, index) => <th scope="col" key={key}>
              {index + 1} · {title}
              <span className="block text-xs font-normal text-[var(--details-muted)]">{hours}</span>
            </th>)}
          </>}
        </tr></thead>
        <tbody>{visible.map(({ id, name, code, record, score }) => (
          <tr key={id}>
            <th scope="row">
              <div className="attendance-student">
                <span aria-hidden="true">{name.split(/\s+/).map(part => part[0]).slice(0, 2).join("")}</span>
                <div>{name}<small>{code}</small></div>
              </div>
            </th>
            {cumulative ? <>
              <td data-label="Attendance score"><Score percent={score.percent} /></td>
              <td data-label="Completed / Held">{score.completed} / {score.possible}</td>
              <td data-label="Days attended">{score.days}</td>
            </> : <>
              <td data-label="Daily status"><DayStatus record={record} /></td>
              {sessions.map(({ key, title }, index) => (
                <td key={key} data-label={`${index + 1} · ${title}`}><SessionTimes entry={record?.sessions[index]} /></td>
              ))}
            </>}
          </tr>
        ))}</tbody>
      </table>
    </div>}
  </>;
}

export default function BatchAttendance({ batchId, projectId, center, user }) {
  const [preview, setPreview] = useState(false);
  const [sampleDate, setSampleDate] = useState(localDay);
  const [cumulative, setCumulative] = useState(false);
  const [liveDate, setLiveDate] = useState(localDay);
  const date = preview ? sampleDate : liveDate;
  const today = localDay();
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);
  const batch = reviewBatches(user, projectId, [center]).find(item => item.id === batchId);

  useEffect(() => {
    if (preview || !batch || !date) return;
    const refresh = () => setRevision(n => n + 1);
    const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel(attendanceChannel) : null;
    if (channel) channel.onmessage = ({ data }) => {
      if (data?.batchId === batch.id && (cumulative ? data.day <= date : data.day === date)) refresh();
    };
    window.addEventListener("focus", refresh);
    return () => {
      channel?.close();
      window.removeEventListener("focus", refresh);
    };
  }, [preview, batch, date, cumulative]);

  useEffect(() => {
    if (preview || !batch || !date) return;
    let active = true;
    const students = batchStudents(batch.id).filter(student => !student.date || student.date <= date);
    async function load() {
      if (cumulative) {
        const scores = await cumulativeAttendance(students, batch.id, date);
        return students.map(({ id, name, code }, index) => ({ id, name, code, score: scores[index] }));
      }
      const records = await attendanceForDay(students.map(s => s.id), date);
      return students.map(({ id, name, code }) => ({
        id, name, code, record: rosterAttendance(records[id], batch.id, id, date),
      }));
    }
    load().then(rows => {
      if (active) setResult({ batch, date, cumulative, rows });
    }).catch(() => {
      if (active) setResult({ batch, date, cumulative, error: true });
    });
    return () => { active = false; };
  }, [preview, batch, date, cumulative, revision]);

  if (!batch) return <p>Attendance is unavailable for this batch.</p>;
  const current = preview ? { rows: sampleAttendance(batch, date, cumulative, today) } :
    result?.batch === batch && result.date === date && result.cumulative === cumulative ? result : null;
  return <section aria-label="LMS attendance" className="attendance-register min-w-0 text-[var(--details-text)]">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h3 className="text-lg font-semibold">LMS attendance</h3>
        <p className="text-sm text-[var(--details-muted)]">{batch.code} · {batch.trade}{!preview && " · Records from this browser"}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label className="flex flex-wrap items-center gap-2">{cumulative ? "Through" : <><span className="sr-only">Attendance </span>Date</>}
          <input className="rounded-lg border border-[var(--details-line)] bg-[var(--details-panel)] p-2" type="date"
            value={date} min={preview ? sampleStart(today) : undefined} max={today} onChange={event => (preview ? setSampleDate : setLiveDate)(event.target.value)} />
        </label>
        {!preview && <button type="button" className="inline-flex items-center gap-2 rounded-lg border border-[var(--details-line)] p-2" onClick={() => setRevision(n => n + 1)}>
          <RefreshCw size={15} aria-hidden="true" /> Refresh
        </button>}
      </div>
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
      <div role="group" aria-label="Attendance view" className="inline-flex gap-1 rounded-xl border border-[var(--details-line)] bg-[var(--role-surface)] p-1">
        {["Daily", "Cumulative"].map(label => (
          <button key={label} type="button" aria-pressed={cumulative === (label === "Cumulative")}
            onClick={() => setCumulative(label === "Cumulative")}
            className="rounded-lg px-4 py-2 text-sm font-medium text-[var(--details-muted)] aria-pressed:bg-[var(--details-panel)] aria-pressed:text-[var(--details-accent)] aria-pressed:shadow-sm">
            {label}
          </button>
        ))}
      </div>
      <button type="button" className="attendance-preview" onClick={() => setPreview(!preview)}>
        <FlaskConical size={16} aria-hidden="true" />{preview ? "Back to LMS records" : "Show sample data"}
      </button>
    </div>
    {preview && <p className="attendance-preview-note">Preview only · 12 fictional students · 30 days</p>}
    {!date ? <p>Choose an attendance date.</p> : preview && (date < sampleStart(today) || date > today) ? <p>Choose a date in the last 30 days.</p> : !current ? <p role="status">Loading attendance…</p> :
      current.error ? <p role="alert">Attendance could not load. Check browser storage and refresh.</p> :
      current.rows.length ? <AttendanceTable key={batch.id + preview} cumulative={cumulative} rows={current.rows} date={date} /> :
      <p className="py-5" role="status">No students were enrolled in this batch on the selected date.</p>}
  </section>;
}
