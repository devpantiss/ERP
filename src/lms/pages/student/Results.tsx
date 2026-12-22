import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Award, ExternalLink } from 'lucide-react'
import { Badge, Card, PageHeader, Progress } from '../../components/ui'
import { ModuleReport } from '../../components/ModuleReport'
import { verifyCertificate, type Certificate, type Enrollment } from '../../services/certificate'
import { performanceFor } from '../../services/performance'
import { useAppStore } from '../../store/useAppStore'
import './results.css'

function Certification({ studentId, batchId, courseId }: Enrollment) {
  const { hash, pathname } = useLocation()
  const navigate = useNavigate()
  const [certificate, setCertificate] = useState<Certificate>()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const token = new URLSearchParams(hash.slice(1)).get('certificate')
  useEffect(() => {
    let active = true
    const storageKey = JSON.stringify(['pantiss-certificate', studentId, batchId, courseId])
    async function load() {
      const publicKey = import.meta.env.VITE_ERP_CERTIFICATE_PUBLIC_KEY
      setLoading(true)
      setError('')
      try {
        const stored = localStorage.getItem(storageKey)
        const signed = token || stored
        if (!signed) return
        if (!publicKey) {
          setError('The ERP issuer key has not been configured. Keep the original link and contact your administrator.')
          return
        }
        const verified = await verifyCertificate(signed, { studentId, batchId, courseId }, publicKey)
        if (!active) return
        setCertificate(verified)
        if (token) {
          localStorage.setItem(storageKey, token)
          navigate(pathname, { replace: true })
        }
      } catch {
        if (active) setError('Unable to verify or save this certificate. Check your student account and the issuer link.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [studentId, batchId, courseId, token, navigate, pathname])

  return <Card className="result-certificate">
    <h2><Award size={22} />Certification</h2>
    {loading ? <p role="status">Checking certificate…</p> : error ? <p role="alert">{error}</p> :
      certificate ? <>
        <Badge tone="success">Certified</Badge>
        <p>{certificate.certificateNumber} · Issued {new Date(certificate.issuedOn + 'T12:00').toLocaleDateString('en-IN', { dateStyle: 'medium' })}</p>
        <a href={certificate.url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">View certificate <ExternalLink /></a>
      </> : <>
        <Badge>No certificate received</Badge>
        <p>When your ERP superadmin sends a signed certificate link, open it while signed in to this account.</p>
      </>}
  </Card>
}

export function Results() {
  const state = useAppStore()
  const studentId = state.currentStudentId
  const assignment = state.training[studentId]
  const { course, modules, cumulativeScore, gradedCount } = performanceFor(state, studentId)
  if (!course || !assignment) return <Navigate to="/student/learning" replace />
  return <div className="student-results">
    <PageHeader title="My results" eyebrow={course.jobRole} description={course.title} />
    <div className="results-summary">
      <Card>
        <h2>Cumulative score</h2>
        <strong>{cumulativeScore === null ? '—' : cumulativeScore + '%'}</strong>
        <Progress value={cumulativeScore ?? 0} small />
        <p>{gradedCount} of {modules.length} modules graded. Each module score carries equal weight.</p>
      </Card>
      <Certification key={studentId + assignment.batchId} studentId={studentId} {...assignment} />
    </div>
    <Card>
      <h2>Module performance</h2>
      <p>Quiz scores and lesson completion are shown separately from module grades.</p>
      <ModuleReport studentId={studentId} />
    </Card>
  </div>
}
