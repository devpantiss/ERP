import { useEffect, useMemo, useState } from "react";
import { mockDb } from "../../mock-db";
import { useAuthStore } from "../../stores/authStore";
import { readLeadWorkForEmployees } from "../../pages/ProjectLead/projectLeadMonitoringModel";
import { useProjectExecutionStore } from "../project-finance/projectExecutionStore";
import { readPunches, trainerBatches } from "../project-details/sessionPhotos";
import { useEmployeeTargetStore } from "./employeeTargetStore";
import { completedTraining, monthlyGoals } from "./goalProgress.js";
import { demoPerformanceProfile } from "./demoPerformance.js";

export function useGoalReports(fallbackUserId, monthKeys, today, center) {
  const user = useAuthStore(state => state.currentUser) || mockDb.users.byId[fallbackUserId];
  const employee = mockDb.employees.byId[user.employeeId];
  const targets = useEmployeeTargetStore(state => state.targets);
  const invoices = useProjectExecutionStore(state => state.invoices);
  const [training, setTraining] = useState(null);
  const months = useMemo(() => monthKeys.split(","), [monthKeys]);
  const needsHours = !mockDb.trainingSessions && targets.some(row =>
    row.empId === user.employeeId && months.includes(row.month) && [row.t1Label, row.t2Label].includes("Training Hours"));

  useEffect(() => {
    if (!needsHours) return;
    let active = true;
    const save = sessions => { if (active) setTraining({ user, sessions }); };
    Promise.all(trainerBatches(user).map(batch => readPunches(user.employeeId, batch.id)))
      .then(records => save(records.flat()))
      .catch(() => save(null));
    return () => { active = false; };
  }, [needsHours, user]);

  return useMemo(() => {
    if (!employee?.projectIds?.length) return [];
    const projects = employee.projectIds.map(id => mockDb.projects.byId[id]).filter(Boolean);
    const work = employee.designation === "Project Head" ? readLeadWorkForEmployees(mockDb, [employee], projects) : null;
    const sample = demoPerformanceProfile(mockDb, employee, employee.projectIds, { today, targets });
    return months.map(month => {
      const db = needsHours && training?.user === user && training.sessions
        ? { ...mockDb, trainingSessions: completedTraining(training.sessions, user.employeeId, month) } : mockDb;
      return monthlyGoals(db, employee, month, {
        today, targets, invoices, center, operations: work?.records, operationsUnavailable: Boolean(work?.errors.length),
      }, sample);
    });
  }, [employee, months, today, targets, invoices, needsHours, training, user, center]);
}
