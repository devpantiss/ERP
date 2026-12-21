import { courses } from '../data/mock'
import { getCourseModules } from '../data/courseTraining'
import { useAppStore, type AppState } from '../store/useAppStore'

export function performanceFor(state: AppState, id: string) {
  const course = courses.find(c => c.id === state.training[id]?.courseId)
  const progress = id === state.currentStudentId ? state : state.studentProgress[id]
  const completed = progress?.completedLessons ?? []
  const scores = state.scores[id] ?? {}
  const modules = getCourseModules(course?.id, completed).map(module => {
    const sessions = module.lessons.filter(l => l.type !== 'Quiz')
    const quiz = module.lessons.find(l => l.type === 'Quiz')
    return {
      ...module, sessions, score: scores[module.id], quiz: quiz && scores[quiz.id],
      done: sessions.filter(l => completed.includes(l.id)).length
    }
  })
  const sessions = modules.flatMap(m => m.sessions)
  const done = modules.reduce((sum, m) => sum + m.done, 0)
  const next = sessions.find(l => !l.locked && !completed.includes(l.id)) ?? sessions[0]
  const percent = sessions.length ? Math.round(100 * done / sessions.length) : 0
  const graded = modules.flatMap(m => m.score === undefined ? [] : [m.score])
  const cumulativeScore = graded.length ? Math.round(graded.reduce((a, b) => a + b, 0) / graded.length) : null
  return { course, modules, cumulativeScore, gradedCount: graded.length, done, total: sessions.length, percent, next, submitted: progress?.submittedAssignments ?? [] }
}

export function useTrainingCourse() {
  const state = useAppStore()
  const { course, percent, next, total } = performanceFor(state, state.currentStudentId)
  return course && { ...course, progress: percent, next: percent === 100 ? 'Complete' : next?.title ?? '', lessons: total }
}
