import { ArrowRight, BookOpen, GraduationCap, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Card, PageHeader, Progress, StatCard } from '../components/ui'
import { batches, centers, projects } from '../data/training'
import { courses } from '../data/mock'
import { performanceFor } from '../services/performance'
import { useAppStore } from '../store/useAppStore'

export function TrainingOverview() {
  const state = useAppStore()
  const enrolled = state.trainees.filter(t => state.training[t.id])
  const groups = batches.flatMap(batch => {
    const students = enrolled.filter(t => state.training[t.id].batchId === batch.id)
    if (!students.length) return []
    const course = courses.find(c => c.id === batch.courseId) ?? { id: batch.id, jobRole: batch.name, title: 'Course pending' }
    const center = centers.find(c => c.id === batch.centerId)!
    const project = projects.find(p => p.id === center.projectId)!
    const total = students.reduce((sum, t) => sum + performanceFor(state, t.id).percent, 0)
    return [{ batch, course, center, project, count: students.length, average: Math.round(total / students.length) }]
  })
  return <div className="tracking">
    <PageHeader eyebrow="Administration" title="Training overview"
      description="Open a batch to review attendance and student performance."
      actions={<Link className="btn btn-primary" to="/admin/users">Manage student access</Link>} />
    <div className="tracking-stats">
      <StatCard label="Enrolled students" value={String(enrolled.length)} detail={`${state.trainees.length - enrolled.length} awaiting assignment`} icon={<Users />} />
      <StatCard label="Batches" value={String(groups.length)} detail="With enrolled students" icon={<GraduationCap />} />
      <StatCard label="Job roles" value={String(new Set(groups.map(g => g.course.id)).size)} detail="In training" icon={<BookOpen />} />
    </div>
    <h2>Enrolled batches</h2>
    <div className="training-group-grid">
      {groups.map(({ batch, center, project, course, count, average }) =>
        <Link className="training-group-card" key={batch.id} to={`/admin/tracking?batch=${batch.id}`}>
          <header><Badge tone="violet">{count} {count === 1 ? 'student' : 'students'}</Badge><ArrowRight size={18} /></header>
          <h3>{batch.name}</h3>
          <p>{project.name} · {center.name}</p>
          <small>{course.title} · {average}% average completion</small>
          <Progress value={average} small />
        </Link>)}
    </div>
    {!groups.length && <Card><p>No students have been assigned to a batch.</p></Card>}
  </div>
}
