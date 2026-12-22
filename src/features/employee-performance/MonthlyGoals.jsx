import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Target, Trophy, TrendingUp } from "lucide-react";
import { mockDb } from "../../mock-db";
import { useAuthStore } from "../../stores/authStore";
import { readLeadWorkForEmployees } from "../../pages/ProjectLead/projectLeadMonitoringModel";
import { indiaToday } from "../project-finance/projectFinanceModel";
import { useProjectExecutionStore } from "../project-finance/projectExecutionStore";
import { readPunches, trainerBatches } from "../project-details/sessionPhotos";
import { monthLabel, recentMonths } from "./employeeReportModel";
import { useEmployeeTargetStore } from "./employeeTargetStore";
import { completedTraining, monthlyGoals, nextStep, percent } from "./goalProgress.js";
import "./monthlyGoals.css";

function Goal({ goal, showProject }) {
  const { achievement, label, actual, target, reached, hint } = goal;
  return <div className="monthly-goal">
    {showProject && <small>{goal.project}</small>}
    <div className="monthly-goal-line">
      <h3>{label}</h3>
      {reached && <CheckCircle2 size={18} aria-label="Target reached" />}
    </div>
    <div className="monthly-goal-line">
      <span><strong>{actual}</strong> of {target}</span>
      {achievement !== null && <b>{percent(achievement)}</b>}
    </div>
    {achievement !== null && <div className="monthly-goal-track" role="progressbar" aria-label={label}
      aria-valuenow={Math.min(100, achievement)} aria-valuetext={`${actual} of ${target}`}>
      <div style={{ width: Math.min(100, achievement) + "%" }} />
    </div>}
    <small>{hint}</small>
  </div>;
}

export default function MonthlyGoals({ fallbackUserId }) {
  const user = useAuthStore(state => state.currentUser) || mockDb.users.byId[fallbackUserId];
  const employee = mockDb.employees.byId[user.employeeId];
  const targets = useEmployeeTargetStore(state => state.targets);
  const invoices = useProjectExecutionStore(state => state.invoices);
  const [period, setPeriod] = useState("");
  const [training, setTraining] = useState(null);
  const today = indiaToday();
  const current = today.slice(0, 7);
  const month = period || current;
  const needsHours = !mockDb.trainingSessions && targets.some(row =>
    row.empId === user.employeeId && row.month === month && [row.t1Label, row.t2Label].includes("Training Hours"));

  useEffect(() => {
    if (!needsHours) return;
    let active = true;
    const save = sessions => { if (active) setTraining({ user, month, sessions }); };
    Promise.all(trainerBatches(user).map(batch => readPunches(user.employeeId, batch.id)))
      .then(records => save(completedTraining(records.flat(), user.employeeId, month)))
      .catch(() => save(null));
    return () => { active = false; };
  }, [needsHours, month, user]);

  const result = useMemo(() => {
    if (!employee?.projectIds?.length) return null;
    const projects = employee.projectIds.map(id => mockDb.projects.byId[id]).filter(Boolean);
    const work = employee.designation === "Project Head" ? readLeadWorkForEmployees(mockDb, [employee], projects) : null;
    const db = needsHours && training?.user === user && training.month === month && training.sessions
      ? { ...mockDb, trainingSessions: training.sessions } : mockDb;
    return monthlyGoals(db, employee, month, {
      today, targets, invoices, operations: work?.records, operationsUnavailable: Boolean(work?.errors.length),
    });
  }, [employee, month, today, targets, invoices, needsHours, training, user]);

  if (!result) return null;
  const { sample, score, goals, met } = result;
  const allMet = goals.length > 0 && goals.length === met;
  const Icon = allMet ? Trophy : Target;
  const title = allMet ? "All targets reached!" : `${met} of ${goals.length} ${goals.length === 1 ? "target" : "targets"} reached`;
  const step = current === month ? nextStep(goals, score) : null;
  const projects = new Set(goals.map(goal => goal.project));
  return <section className="monthly-goals" aria-label="My monthly targets">
    <div className="monthly-goals-header">
      <h2><Icon size={20} aria-hidden="true" /> My monthly targets</h2>
      {sample && <span>Sample data</span>}
      <select aria-label="Target month" value={month} onChange={event => setPeriod(event.target.value)}>
        {recentMonths(current, 24).map(key => <option key={key} value={key}>{monthLabel(key)}</option>)}
      </select>
    </div>
    {!goals.length ? <p className="monthly-goals-empty">No targets assigned for {monthLabel(month)}. Choose another month to review earlier goals.</p> :
      <div className="monthly-goals-content">
        <div className="monthly-goals-body">
          <div className="monthly-goals-summary">
            <div className="monthly-ring">
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="44" />
                {score > 0 && <circle cx="50" cy="50" r="44" pathLength="100" strokeDasharray={`${score} 100`} transform="rotate(-90 50 50)" />}
              </svg>
              <strong>{score === null ? "—" : percent(score)}</strong>
            </div>
            <div><b>{title}</b><small>{score === null ? "Awaiting measurements" : "Monthly score"}</small>
              {projects.size === 1 && <small>{goals[0].project}</small>}</div>
          </div>
          <div className="monthly-goals-list">
            {goals.map((goal, i) => <Goal key={goal.project + goal.label + i} goal={goal} showProject={projects.size > 1} />)}
          </div>
        </div>
        {step && <div className="monthly-next">
          <TrendingUp size={20} aria-hidden="true" />
          <p>{step.text}</p>
          {step.to && <Link to={step.to}>{step.link} <ArrowRight size={15} aria-hidden="true" /></Link>}
        </div>}
      </div>}
  </section>;
}
