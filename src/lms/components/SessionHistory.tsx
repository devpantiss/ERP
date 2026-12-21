import { useRef } from 'react'
import { ChevronDown, Clock3, Expand, LogIn, LogOut, X } from 'lucide-react'
import { sessions, type AttendanceDay, type Punch } from '../services/attendance'
import { CheckInLocation } from './CheckInLocation'
import './session-history.css'

export const punchTime = (punch: Punch) =>
  new Date(punch.timestamp).toLocaleTimeString([], { timeStyle: 'short' })

function duration(start: Punch, end: Punch) {
  const minutes = Math.floor((end.timestamp - start.timestamp) / 60000)
  if (minutes < 1) return 'Under 1 min'
  if (minutes < 60) return `${minutes} min`
  return [Math.floor(minutes / 60) + ' hr', minutes % 60 ? minutes % 60 + ' min' : ''].join(' ').trim()
}

function Evidence({ punch, label, outgoing = false }: { punch: Punch; label: string; outgoing?: boolean }) {
  const preview = useRef<HTMLDialogElement>(null)
  const photoLabel = label + ' photo'
  const Icon = outgoing ? LogOut : LogIn
  return <details className="punch-evidence">
    <summary>
      <span className="punch-label"><Icon size={17} aria-hidden="true" />{label}</span>
      <time dateTime={new Date(punch.timestamp).toISOString()}>{punchTime(punch)}</time>
      <ChevronDown size={16} aria-hidden="true" />
    </summary>
    <div className="punch-detail">
      <button type="button" className="punch-thumbnail" aria-label={`Preview ${photoLabel}`}
        aria-haspopup="dialog" onClick={() => preview.current?.showModal()}>
        <img src={punch.photo} alt="" width="64" height="64" loading="lazy" />
        <Expand size={18} aria-hidden="true" />
      </button>
      <CheckInLocation fix={punch.location} />
    </div>
    <dialog ref={preview} className="punch-preview" aria-label={photoLabel}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close() }}>
      <div>
        <div className="punch-preview-bar">
          <div>
            <strong>{photoLabel}</strong>
            <time dateTime={new Date(punch.timestamp).toISOString()}>
              {new Date(punch.timestamp).toLocaleDateString([], { dateStyle: 'medium' })} · {punchTime(punch)}
            </time>
          </div>
          <button type="button" aria-label="Close photo preview" onClick={() => preview.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <img src={punch.photo} alt={photoLabel} loading="lazy" />
      </div>
    </dialog>
  </details>
}

export function SessionHistory({ record }: { record: AttendanceDay }) {
  return <div className="session-history">
    {record.legacy && <Evidence punch={record.legacy} label="Daily check-in · Session unspecified" />}
    {record.sessions && sessions.map(({ key, title, hours }, index) => {
      const entry = record.sessions?.[key]
      return <section key={key} className="history-session" aria-label={`Session ${index + 1}, ${title}`}>
        <div className="history-session-head">
          <span className="history-number">{String(index + 1).padStart(2, '0')}</span>
          <div><strong>{title}</strong><span className="history-hours">{hours}</span></div>
          {entry?.punchOut
            ? <span className="history-duration"><Clock3 size={14} aria-hidden="true" />{duration(entry.punchIn, entry.punchOut)} recorded</span>
            : <span className="history-pending">{entry ? 'No punch-out recorded' : 'No punch-in recorded'}</span>}
        </div>
        {entry && <div className="history-pair">
          <Evidence punch={entry.punchIn} label="Punch in" />
          {entry.punchOut && <Evidence punch={entry.punchOut} label="Punch out" outgoing />}
        </div>}
      </section>
    })}
  </div>
}
