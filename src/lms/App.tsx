import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './layouts/AppShell';
import { useAppStore } from './store/useAppStore';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { Results } from './pages/student/Results';
import { Attendance } from './pages/student/Attendance';
import { Catalog } from './pages/student/Catalog';
import { CourseDetails, CoursePlayer } from './pages/student/CourseExperience';
import { AssignmentDetail, PracticalsRedirect } from './pages/student/Assignments';
import { Quiz } from './pages/student/Quiz';
import { Achievements, CalendarPage, Discussions, Profile, SkillUniverse } from './pages/student/StudentMore';
import { TrainingOverview } from './pages/TrainingOverview';
import { BatchTracking } from './pages/BatchTracking';
import { AdminAnalytics, AdminCourses, AdminGeneric, AdminUsers } from './pages/admin/AdminPages';

import { Button } from './components/ui';
import type { Role } from './types';

function RoleGate({ role }: { role: Role }) {
  const { role: current, isAuthenticated } = useAppStore();
  const { pathname, hash } = useLocation();
  if (!isAuthenticated) return <ReturnToLogin certificate={pathname === '/student/results' && hash.startsWith('#certificate=') ? hash : ''} />;
  return current === role ? <AppShell /> : <Navigate to={`/${current}`} replace />;
}

function NotFound() {
  return <div className="not-found"><span>404</span><h1>This path drifted out of orbit.</h1><p>The learning universe is vast, but this page doesn’t exist.</p><Button onClick={() => history.back()}>Go back</Button></div>;
}

function ReturnToLogin({ certificate = '' }: { certificate?: string }) {
  useEffect(() => {
    window.location.replace('/lms-login' + certificate);
  }, [certificate]);
  return null;
}

export default function App() {
  const { role, isAuthenticated } = useAppStore();
  return <Routes>
    <Route path="/" element={isAuthenticated ? <Navigate to={`/${role}`} replace /> : <ReturnToLogin />} />
    <Route path="/login" element={<ReturnToLogin />} />
    <Route element={<RoleGate role="student" />}>
      <Route path="/student" element={<StudentDashboard />} />
      <Route path="/student/learning" element={<Catalog />} />
      <Route path="/student/explore" element={<Navigate to="/student/learning" replace />} />
      <Route path="/student/courses/:courseId" element={<CourseDetails />} />
      <Route path="/student/courses/:courseId/learn/:lessonId" element={<CoursePlayer />} />
      <Route path="/student/assignments" element={<PracticalsRedirect />} />
      <Route path="/student/assignments/:id" element={<AssignmentDetail />} />
      <Route path="/student/quiz/:id" element={<Quiz />} />
      <Route path="/student/results" element={<Results />} />
      <Route path="/student/attendance" element={<Attendance />} />
      <Route path="/student/calendar" element={<CalendarPage />} />
      <Route path="/student/skills" element={<SkillUniverse />} />
      <Route path="/student/paths" element={<Navigate to="/student/learning" replace />} />
      <Route path="/student/discussions" element={<Discussions />} />
      <Route path="/student/achievements" element={<Achievements />} />
      <Route path="/student/certificates" element={<Navigate to="/student/results" replace />} />
      <Route path="/student/profile" element={<Profile />} />
    </Route>
    <Route element={<RoleGate role="admin" />}>
      <Route path="/admin" element={<TrainingOverview />} />
      <Route path="/admin/tracking" element={<BatchTracking />} />
      <Route path="/admin/groups" element={<Navigate to="/admin/users" replace />} />
      <Route path="/admin/users" element={<AdminUsers />} />
      <Route path="/admin/courses" element={<AdminCourses />} />
      <Route path="/admin/analytics" element={<AdminAnalytics />} />
      {(['enrollments', 'learning-paths', 'skills', 'content', 'certificates', 'reports', 'announcements', 'audit-log', 'settings'] as const).map(path => <Route key={path} path={`/admin/${path}`} element={path === 'enrollments' ? <AdminUsers /> : <AdminGeneric kind={path === 'learning-paths' ? 'paths' : path === 'audit-log' ? 'audit' : path} />} />)}
    </Route>
    <Route path="*" element={<NotFound />} />
  </Routes>;
}
