import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarCheck, ChevronDown, Download, GraduationCap, Users } from 'lucide-react'
import { Avatar, Badge, Button, Card, EmptyState, PageHeader, Progress, StatCard } from '../components/ui'
import { SessionHistory } from '../components/SessionHistory'
import { ModuleReport } from '../components/ModuleReport'
import { batches, centers, projects } from '../data/training'
import { courses } from '../data/mock'
import { attendanceForDay, localDay, attendanceSummary, exportAttendance, completedSessions, sessions, type AttendanceDay } from '../services/attendance'
import { performanceFor } from '../services/performance'
import { useAppStore } from '../store/useAppStore'
import './tracking.css'

export function BatchTracking() {
  const state = useAppStore()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [day, setDay] = useState(localDay)
  const [records, setRecords] = useState<Record<string, AttendanceDay>>()
  const [failed, setFailed] = useState(false)
  const { trainees, training, role } = state
  const enrolled = trainees.filter(t => training[t.id])
  const available = batches.filter(batch => enrolled.some(t => training[t.id].batchId === batch.id))
  const batch = available.find(b => b.id === params.get('batch')) ?? available[0]
  const center = centers.find(c => c.id === batch?.centerId)
  const course = courses.find(c => c.id === batch?.courseId) ?? { jobRole: batch?.name, title: 'Course pending' }
  const students = enrolled.filter(t => training[t.id].batchId === batch?.id)
  const rows = students.map(t => ({ ...t, ...performanceFor(state, t.id) }))
  const visible = rows.filter(t => [t.name, t.email, state.credentials[t.id]?.loginId].some(value =>
    value?.toLowerCase().includes(search.trim().toLowerCase())))
  const ids = JSON.stringify(students.map(t => t.id))
  useEffect(() => {
    let active = true
    setRecords(undefined)
    setFailed(false)
    attendanceForDay(JSON.parse(ids), day).then(data => {
      if (active) setRecords(data)
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [ids, day])

  if (!batch || !center || !course) return <Card><EmptyState icon={<Users />} title="No enrolled students" body="Batches appear here after an administrator assigns students." /></Card>
  function checkIn(id: string) {
    const record = records?.[id]
    return record?.batchId && record.batchId !== batch.id ? undefined : record
  }
  const completed = students.reduce((sum, t) => sum + completedSessions(checkIn(t.id)), 0)
  const average = Math.round(rows.reduce((sum, row) => sum + row.percent, 0) / rows.length)
  const query = new URLSearchParams({ project: center.projectId, center: center.id, batch: batch.id })
  const select = (id: string) => {
    setSearch('')
    setParams({ batch: id })
  }
  const activeCenters = centers.filter(c => available.some(b => b.centerId === c.id))
  function exportBatch() {
    const report = {
      source: 'Pantiss LMS',
      generatedAt: new Date().toISOString(),
      project: projects.find(p => p.id === center?.projectId),
      center, batch, jobRole: course?.jobRole, attendanceDate: day,
      students: rows.map(row => {
        const entry = checkIn(row.id)
        return {
          studentId: row.id, name: row.name,
          attendance: exportAttendance(entry),
          completionPercent: row.percent, cumulativeScore: row.cumulativeScore,
          modules: row.modules.map(m => ({
            id: m.id, title: m.title, completedSessions: m.done, totalSessions: m.sessions.length,
            trainerScore: m.score ?? null, quizScore: m.quiz ?? null
          })),
          submittedAssignments: row.submitted
        }
      })
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `lms-${batch.id}-${day}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <div className="tracking">
    <PageHeader eyebrow={'Training delivery'} title="Batch tracking"
      description="Review daily attendance, lesson completion and module scores."
      actions={<>{role === 'admin'  && <Link className="btn btn-secondary" to={'/admin/users?' + query}>Manage student access</Link>}
        <Button onClick={exportBatch} disabled={!records} title="Download the whole batch with attendance for the selected date and current results"><Download />Export batch JSON</Button></>} />
    <div className="tracking-filters">
      <label>Project<select value={center.projectId} onChange={e => {
        const first = activeCenters.find(c => c.projectId === e.target.value)!
        select(available.find(b => b.centerId === first.id)!.id)
      }}>{projects.filter(p => activeCenters.some(c => c.projectId === p.id)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>Center<select value={center.id} onChange={e => select(available.find(b => b.centerId === e.target.value)!.id)}>
        {activeCenters.filter(c => c.projectId === center.projectId).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select></label>
      <label>Batch<select value={batch.id} onChange={e => select(e.target.value)}>
        {available.filter(b => b.centerId === center.id).map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
      </select></label>
      <label>Attendance date<input type="date" value={day} max={localDay()} onChange={e => { if (e.target.value && e.target.validity.valid) setDay(e.target.value) }} /></label>
    </div>
    <div className="tracking-stats">
      <StatCard label="Enrolled" value={String(rows.length)} detail={course.jobRole} icon={<Users />} />
      <StatCard label="Sessions attended" value={records ? completed + '/' + (rows.length * sessions.length) : '—'} detail={failed ? 'Attendance unavailable' : day === localDay() ? 'Today' : day} icon={<CalendarCheck />} />
      <StatCard label="Average completion" value={average + '%'} detail={rows[0].modules.length + ' modules'} icon={<GraduationCap />} />
    </div>
    <Card>
      <header className="tracking-head"><div><h2>{course.title}</h2><p>{batch.name}</p></div>
        <input type="search" placeholder="Search name, email or ID" aria-label="Search students" value={search} onChange={e => setSearch(e.target.value)} />
      </header>
      {!visible.length && <p>No matching students in this batch.</p>}
      {visible.map(row => {
        const entry = checkIn(row.id)
        return <details className="tracking-student" key={batch.id + row.id} open={params.get('student') === row.id}>
          <summary>
            <div className="tracking-name"><Avatar name={row.name} /><div><strong>{row.name}</strong>
              <small>{row.email}</small></div></div>
            <Badge tone={entry ? completedSessions(entry) === sessions.length ? 'success' : 'violet' : 'neutral'}>{entry ? attendanceSummary(entry) : failed ? 'Unavailable' : records ? 'No check-in' : 'Loading…'}</Badge>
            <div><small>{row.percent}% complete</small><Progress value={row.percent} small /></div>
            <small>{row.cumulativeScore !== null ? row.cumulativeScore + '% avg. score' : 'Not graded'}</small>
            <ChevronDown size={18} />
          </summary>
          <div className="tracking-detail">
            <p>{course.jobRole} · {row.status} · {row.done}/{row.total} sessions · {row.gradedCount}/{row.modules.length} modules graded</p>
            {entry && <SessionHistory key={entry.day} record={entry} />}
            <ModuleReport studentId={row.id} />
          </div>
        </details>
      })}
    </Card>
  </div>
}
