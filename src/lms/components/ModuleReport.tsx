import { assignments } from '../data/mock'
import { performanceFor } from '../services/performance'
import { useAppStore } from '../store/useAppStore'
import { Badge, Progress } from './ui'

export function ModuleReport({ studentId }: { studentId: string }) {
  const state = useAppStore()
  const { modules, course, submitted } = performanceFor(state, studentId)
  return <div className="module-report">
    {modules.map(m => <div key={m.id} className="module-result">
      <div>
        <strong>{m.title}</strong>
        <p>{m.done} of {m.sessions.length} sessions complete
          {m.quiz !== undefined && ` · Quiz ${m.quiz}%`}</p>
        <Progress value={100 * m.done / m.sessions.length} small />
      </div>
      <Badge tone={m.score === undefined ? 'neutral' : 'violet'}>{m.score === undefined ? 'Not graded' : `Score ${m.score}%`}</Badge>
    </div>)}
    {assignments.filter(a => a.course === course?.title).map(a =>
      <p key={a.id}>{a.title} · {submitted.includes(a.id) ? 'Submitted' : 'Awaiting submission'}</p>)}
  </div>
}
