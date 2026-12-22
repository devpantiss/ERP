import { useNavigate } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { useTrainingCourse } from '../../services/performance';
import { projects, centers, batches } from '../../data/training';
import { useAppStore } from '../../store/useAppStore';
import { Card, CourseCard, EmptyState, PageHeader, Badge } from '../../components/ui';

export function Catalog() {const currentStudentId=useAppStore(s=>s.currentStudentId);
 const navigate = useNavigate();
 const assignment = useAppStore(s => s.training[currentStudentId]);
 const course = useTrainingCourse();
 const trainee = useAppStore(s => s.trainees.find(t => t.id === currentStudentId));
 const jobRole = currentStudentId.startsWith('erp-') ? trainee?.department : course?.jobRole;
 return <div><PageHeader eyebrow="MY TRAINING" title="Your assigned training" description="Your administrator manages your project, center, batch, and job role." />
 {assignment && <Card className="training-placement"><Badge tone="violet">Training enrollment</Badge><dl>
 {[['Project', projects.find(p => p.id === assignment.projectId)?.name], ['Training center', centers.find(c => c.id === assignment.centerId)?.name], ['Batch', batches.find(b => b.id === assignment.batchId)?.name], ['Job role', jobRole]].map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
 </dl></Card>}
 {course && assignment ? <div className="assigned-course"><CourseCard course={course} onOpen={() => navigate(`/student/courses/${course.id}`)} /></div> : <Card><EmptyState icon={<BookOpen />} title="Your training is being arranged" body={assignment ? "Your batch is linked. You can mark attendance while your center arranges your course." : "Contact your center for your batch and course assignment."} /></Card>}
 </div>;
}
