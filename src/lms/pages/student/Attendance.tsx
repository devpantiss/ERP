import { useEffect, useRef, useState } from 'react'
import { BookOpen, CalendarDays, Camera, CheckCircle2, FlaskConical, ShieldCheck, Check, Circle, ChevronLeft, ChevronRight, Minus, Clock3, LocateFixed, MapPin, ScanFace, X } from 'lucide-react'
import { Badge, Button, Card, PageHeader } from '../../components/ui'
import { useAppStore } from '../../store/useAppStore'
import { CheckInLocation } from '../../components/CheckInLocation'
import { SessionHistory, punchTime } from '../../components/SessionHistory'
import { sessions, completedSessions, nextPunch, attendanceSummary, currentPlace, localDay, attendanceForDay, attendanceInRange, saveAttendance, type AttendanceDay, type LocationFix } from '../../services/attendance'
import { addDays, format, startOfWeek } from 'date-fns'
import './attendance.css'

type PhotoProps = {
  photo: string
  onChange: (photo: string) => void
  open: boolean
  setOpen: (open: boolean) => void
}

function PhotoCapture({ photo, onChange, open, setOpen }: PhotoProps) {
  const video = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    const player = video.current!
    player.scrollIntoView({ block: 'center' })
    setReady(false)
    setError('')
    let cancelled = false
    let stream: MediaStream | undefined
    const stop = () => stream?.getTracks().forEach(track => track.stop())
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
        if (cancelled) return stop()
        player.srcObject = stream
        await player.play()
      } catch {
        if (cancelled) return
        setOpen(false)
        setError('Unable to open the camera. Check camera access and close other camera apps, then retry.')
      }
    }
    void start()
    return () => {
      cancelled = true
      stop()
      player.srcObject = null
    }
  }, [open])

  function capture() {
    const player = video.current!
    const size = Math.min(player.videoWidth, player.videoHeight)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = Math.min(size, 640)
    const context = canvas.getContext('2d')
    if (!context || !size || player.readyState < 2) {
      setError('No camera frame available. Reopen the camera to retry.')
      setOpen(false)
      return
    }
    context.drawImage(player, (player.videoWidth - size) / 2, (player.videoHeight - size) / 2,
      size, size, 0, 0, canvas.width, canvas.height)
    onChange(canvas.toDataURL('image/jpeg', 0.82))
    setOpen(false)
  }

  return <div className="attendance-camera">
    <div className={open || photo ? 'attendance-frame' : 'attendance-frame is-empty'}>
      {open ? <video ref={video} muted playsInline onPlaying={() => setReady(true)} aria-label="Live camera preview" />
        : photo ? <img src={photo} alt="Your check-in photo" />
        : <><ScanFace size={52} strokeWidth={1.3} /><span>Center your face here</span></>}
    </div>
    {error && <p role="alert">{error}</p>}
    <div className="attendance-actions">
      {open ? <>
        <Button disabled={!ready} onClick={capture}><Camera />Take photo</Button>
        <Button variant="secondary" onClick={() => setOpen(false)}><X />Cancel</Button>
      </> : <Button variant="secondary" onClick={() => setOpen(true)}><Camera />{photo ? 'Retake photo' : 'Open camera'}</Button>}
    </div>
  </div>
}

const weekRange = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

function WeeklyHistory({ studentId, day, punchCount }: { studentId: string; day: string; punchCount: number }) {
  const [offset, setOffset] = useState(0)
  const [selected, setSelected] = useState('')
  const [records, setRecords] = useState<AttendanceDay[]>()
  const [failed, setFailed] = useState(false)
  const first = startOfWeek(addDays(new Date(day + 'T12:00'), offset * 7), { weekStartsOn: 1 })
  const dates = Array.from({ length: 7 }, (_, i) => addDays(first, i))
  const start = localDay(first)
  const end = localDay(dates[6])
  const count = records?.reduce((sum, record) => sum + completedSessions(record), 0) ?? 0
  const detail = records?.find(record => record.day === selected)

  useEffect(() => {
    let active = true
    setFailed(false)
    attendanceInRange(studentId, start, end).then(data => {
      if (active) setRecords(data)
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [studentId, start, end, punchCount])

  function showWeek(next: number) {
    if (next === offset) return
    setRecords(undefined)
    setSelected('')
    setOffset(next)
  }

  return <Card className="attendance-week">
    <header>
      <div>
        <h2>Weekly history</h2>
        <p aria-live="polite">{weekRange.formatRange(first, dates[6])}
          {records && !failed && <span> · {count} {count === 1 ? 'session' : 'sessions'} completed</span>}
        </p>
      </div>
      <div className="week-nav">
        <Button variant="ghost" aria-label="Previous week" onClick={() => showWeek(offset - 1)}><ChevronLeft /></Button>
        <Button variant="ghost" disabled={!offset} onClick={() => showWeek(0)}>This week</Button>
        <Button variant="ghost" disabled={!offset} aria-label="Next week" onClick={() => showWeek(offset + 1)}><ChevronRight /></Button>
      </div>
    </header>
    {failed ? <p role="alert">History unavailable. Check your browser storage settings and reload.</p> :
      <ol className="week-days" aria-label="Daily attendance" aria-busy={!records}>
        {dates.map(date => {
          const key = localDay(date)
          const entry = records?.find(record => record.day === key)
          const isToday = key === day
          const status = !records ? 'Loading' : entry ? attendanceSummary(entry) :
            isToday ? 'Pending' : key > day ? 'Upcoming' : 'No check-in'
          const partial = entry?.sessions && nextPunch(entry)
          const Icon = partial ? Clock3 : entry ? Check : isToday ? Clock3 : key > day ? Circle : Minus
          const content = <>
            <span>{format(date, 'EEE')}</span>
            <strong>{date.getDate()}</strong>
            {entry?.sessions ? <b className="week-count">{completedSessions(entry)}/{sessions.length}</b> : <Icon size={16} aria-hidden="true" />}
            <small>{entry?.sessions ? partial?.type === 'punchOut' ? 'In progress' : partial ? 'Partial' : 'Completed' : status}</small>
          </>
          return <li key={key} aria-current={isToday ? 'date' : undefined}>
            {entry ? <button aria-expanded={selected === key}
              aria-label={`${format(date, 'EEEE d MMMM')}, ${status}. Check-in details`}
              onClick={() => setSelected(selected === key ? '' : key)}>{content}</button>
              : <div>{content}</div>}
          </li>
        })}
      </ol>}
    {!failed && records && <div className="week-key" aria-hidden="true">
      {count > 0 && <span>Sessions completed / total</span>}
      <span><Minus size={15} />No check-in</span>
      {offset === 0 && !punchCount && <span><Clock3 size={13} />Pending</span>}
      {end > day && <span><Circle size={12} />Upcoming</span>}
    </div>}
    {detail && <div className="week-detail" key={detail.day}>
      <div className="attendance-row">
        <strong>{format(new Date(detail.day + 'T12:00'), 'EEEE, d MMM')}</strong>
        <Button variant="ghost" aria-label="Close check-in details" onClick={() => setSelected('')}><X /></Button>
      </div>
      <SessionHistory record={detail} />
    </div>}
    {!detail && !failed && records && <p className="week-caption">{records.length
      ? 'Select a day to review session times, photos and locations.'
      : offset ? 'No check-ins were recorded this week.' : 'Your first check-in this week will appear here.'}</p>}
  </Card>
}

function SessionPlan({ today }: { today?: AttendanceDay }) {
  const completed = completedSessions(today)
  const step = nextPunch(today)
  return <Card className="attendance-plan">
    <div className="session-header">
      <div>
        <h2>Today’s sessions</h2>
        <p>{completed} of {sessions.length} completed</p>
      </div>
      <div className="session-ring" aria-hidden="true">
        <svg viewBox="0 0 44 44">
          <circle cx="22" cy="22" r="19" />
          <circle cx="22" cy="22" r="19" pathLength="100" strokeDasharray={`${completed * 100 / sessions.length} 100`} />
        </svg>
        <span>{completed}/{sessions.length}</span>
      </div>
    </div>
    <ol className="session-plan">
      {sessions.map(({ key, title, hours }, index) => {
        const entry = today?.sessions?.[key]
        const current = step?.index === index
        const Icon = entry?.punchOut ? Check : key === 's3' ? FlaskConical : BookOpen
        return <li key={key} aria-current={current ? 'step' : undefined} data-done={Boolean(entry?.punchOut)}>
          <span className="session-icon"><Icon size={18} aria-hidden="true" /></span>
          <div>
            <span className="session-time">Session {index + 1} · {hours}</span>
            <strong>{title}</strong>
            <small>{entry ? `In ${punchTime(entry.punchIn)}${entry.punchOut ? ' · Out ' + punchTime(entry.punchOut) : ' · In progress'}`
              : current ? 'Ready to punch in' : 'Upcoming'}</small>
          </div>
        </li>
      })}
    </ol>
    {today?.legacy && <p>Your earlier check-in is saved in weekly history.</p>}
  </Card>
}

function DailyAttendance({ studentId, day }: { studentId: string; day: string }) {
  const [today, setToday] = useState<AttendanceDay>()
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let active = true
    attendanceForDay([studentId], day).then(data => {
      if (active) {
        setToday(data[studentId])
        setLoaded(true)
      }
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [studentId, day])

  const step = nextPunch(today)
  const completed = completedSessions(today)
  const punchCount = completed * 2 + (step?.type === 'punchOut' ? 1 : 0)
  return <div className="attendance">
    <PageHeader title="My attendance" actions={<time dateTime={day} className="attendance-date">
      <CalendarDays size={17} aria-hidden="true" />{format(new Date(day + 'T12:00'), 'EEEE, d MMMM yyyy')}
    </time>} />
    {failed ? <p role="alert">Allow browser storage and reload to open attendance.</p>
      : !loaded ? <p role="status">Loading attendance…</p>
      : <div className="attendance-today">
        <Card className="check-in-panel">
          {step ? <PunchForm key={step.session.key + step.type} studentId={studentId} day={day} step={step} onSave={setToday} />
            : <div className="attendance-finished" role="status">
                <CheckCircle2 size={44} aria-hidden="true" />
                <h2>All three sessions completed today.</h2>
                <p>Review your punch times in weekly history.</p>
              </div>}
        </Card>
        <SessionPlan today={today} />
      </div>}
    <WeeklyHistory studentId={studentId} day={day} punchCount={punchCount} />
  </div>
}

type PunchFormProps = {
  studentId: string
  day: string
  step: NonNullable<ReturnType<typeof nextPunch>>
  onSave: (record: AttendanceDay) => void
}

function PunchForm({ studentId, day, step, onSave }: PunchFormProps) {
  const action = step.type === 'punchIn' ? 'Punch in' : 'Punch out'
  const [cameraOpen, setCameraOpen] = useState(false)
  const [photo, setPhoto] = useState('')
  const [fix, setFix] = useState<LocationFix>()
  const locationPanel = useRef<HTMLDivElement>(null)
  const [locating, setLocating] = useState(false)
  const [includePlace, setIncludePlace] = useState(true)
  const [placeFailed, setPlaceFailed] = useState(false)
  const request = useRef<AbortController | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')


  useEffect(() => () => request.current?.abort(), [])

  function locate() {
    setPlaceFailed(false)
    setError('')
    setFix(undefined)
    if (!navigator.geolocation) return setError('Location requires a supported browser on HTTPS or localhost.')
    setLocating(true)
    const controller = new AbortController()
    request.current = controller
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      if (controller.signal.aborted) return
      const { latitude, longitude, accuracy } = coords
      const location: LocationFix = { latitude, longitude, accuracy }
      if (includePlace) {
        location.place = await currentPlace(coords).catch(() => undefined)
        if (controller.signal.aborted) return
        setPlaceFailed(!location.place)
      }
      setFix(location)
      setLocating(false)
    }, failure => {
      setLocating(false)
      setError(failure.code === 1 ? 'Allow location access in your browser settings and retry.'
        : 'Location unavailable. Check your device location settings and try again.')
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 })
  }

  async function submit() {
    if (saving || locating) return
    if (localDay() !== day) {
      setError('The date has changed. Reload attendance to start a new day.')
      return
    }
    if (!photo || cameraOpen) {
      setCameraOpen(true)
      return
    }
    if (!fix) {
      locationPanel.current?.scrollIntoView({ block: 'center' })
      locationPanel.current?.querySelector('button')?.focus({ preventScroll: true })
      return
    }
    setSaving(true)
    setError('')
    const key = { studentId, batchId: useAppStore.getState().training[studentId]?.batchId, day }
    try {
      onSave(await saveAttendance(key, step, { timestamp: Date.now(), location: fix, photo }))
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === 'ConstraintError') {
        window.location.reload()
      } else {
        setError('Attendance could not be saved. Check available browser storage and retry.')
      }
    } finally {
      setSaving(false)
    }
  }

  const ready = Number(Boolean(photo && !cameraOpen)) + Number(Boolean(fix))
  const guidance = cameraOpen ? 'Take a photo or cancel the camera to continue.'
    : !photo ? `Tap ${action} to open the camera for a new selfie.`
    : locating ? 'Getting your current location…'
    : !fix ? `Select Capture location before you ${action.toLowerCase()}.`
    : `Selfie and location captured. Tap ${action} to save.`
  return <>
    <header className="punch-heading">
      <div>
        <span>Session {step.index + 1} · {step.session.hours}</span>
        <h2 role="status">{action} · {step.session.key === 's3' ? 'Practical lab' : 'Theory class'}</h2>
      </div>
      <Badge tone={ready === 2 ? 'success' : 'violet'}>{ready}/2 ready</Badge>
    </header>
    <div className="attendance-grid">
      <div>
        <div className="attendance-step">
          <Camera aria-hidden="true" /><strong>Selfie</strong>
          {photo && !cameraOpen && <Badge tone="success">Captured</Badge>}
        </div>
        <PhotoCapture photo={photo} onChange={setPhoto} open={cameraOpen} setOpen={setCameraOpen} />
      </div>
      <div className="attendance-location" ref={locationPanel}>
        <div className="attendance-step">
          <MapPin aria-hidden="true" /><strong>Location</strong>
          {fix && <Badge tone="success">Captured</Badge>}
        </div>
        <div className="location-settings">
          <p>{fix ? 'Location recorded for this punch.' : 'Allow location access to record where you are.'}</p>
          <label className="place-option">
            <input type="checkbox" checked={includePlace} disabled={locating || saving}
              onChange={event => setIncludePlace(event.target.checked)} />
            <span>Include place name <small>When selected, capturing your location sends coordinates to BigDataCloud.</small></span>
          </label>
        </div>
        <Button variant="secondary" disabled={locating || saving} onClick={locate}>
          <LocateFixed />{locating ? 'Locating…' : fix ? 'Refresh location' : 'Capture location'}
        </Button>
      </div>
    </div>
    {fix && <CheckInLocation fix={fix} />}
    {placeFailed && <p role="status">Place name unavailable. You can still check in or refresh your location.</p>}
    {error && <p role="alert">{error}</p>}
    <div className="punch-footer">
      <p id="punch-guidance" role="status" className="punch-guidance">{guidance}</p>
      <Button aria-describedby="punch-guidance" disabled={saving || locating || cameraOpen} onClick={submit}>
        {ready === 2 ? <CheckCircle2 /> : photo ? <LocateFixed /> : <Camera />}{saving ? 'Saving…' : action + ' · Session ' + (step.index + 1)}
      </Button>
      <p className="attendance-note"><ShieldCheck size={15} aria-hidden="true" />Your photo and attendance are saved in this browser.</p>
    </div>
  </>
}

export function Attendance() {
  const studentId = useAppStore(state => state.currentStudentId)
  const [day, setDay] = useState(() => localDay())
  useEffect(() => {
    const refresh = () => setDay(localDay())
    const interval = window.setInterval(refresh, 15000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  return <DailyAttendance key={studentId + day} studentId={studentId} day={day} />
}
