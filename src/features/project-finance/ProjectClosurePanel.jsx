import { useState } from "react";
import { mockDb, getRoleScopes } from "../../mock-db";
import AuditTrail from "../../components/common/AuditTrail";
import { useProjectExecutionStore } from "./projectExecutionStore";

const labels = { REQUESTED: "Closure requested", APPROVED: "Closure approved", RETURNED: "Returned to Project Head" };

export default function ProjectClosurePanel({ project, user }) {
  const closure = useProjectExecutionStore((state) => state.closures[project.id]);
  const changeClosure = useProjectExecutionStore((state) => state.changeClosure);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const scope = getRoleScopes(user, mockDb);
  const isLead = scope.roleCodes.includes("PROJECT_HEAD") && scope.projectIds.includes(project.id);
  const isVertical = scope.roleCodes.includes("SUPER_ADMIN") && scope.schoolIds.includes(mockDb.projects.byId[project.id]?.schoolId);
  const closed = closure?.status === "APPROVED" || project.status.toUpperCase() === "CLOSED";
  const pending = closure?.status === "REQUESTED";
  const canRequest = isLead && !pending && !closed && project.status.toUpperCase() !== "CANCELLED";
  const canDecide = isVertical && pending && !closed;

  function submit(event) {
    event.preventDefault();
    try {
      changeClosure(project.id, event.nativeEvent.submitter?.value || "REQUESTED", note, user);
      setError("");
      setNote("");
    } catch (issue) {
      setError(issue.message);
    }
  }

  return (
    <section id="project-closure" className="lead-workspace financial-project project-closure-panel" aria-labelledby="project-closure-heading">
      <header className="lead-header">
        <div><h2 id="project-closure-heading">Project closure</h2>
          <p>{closed ? "This project is closed." : pending ? "Waiting for Super Admin approval." : closure?.status === "RETURNED" ? "Returned to the Project Head for follow-up." : "The Project Head requests closure and the Super Admin makes the final decision."}</p>
        </div>
        <span className="lead-status" role="status">{closed ? "Closed" : pending ? "Pending approval" : closure?.status === "RETURNED" ? "Returned" : project.status}</span>
      </header>
      {(canRequest || canDecide) && <form className="financial-form" onSubmit={submit}>
        <label>{canRequest ? "Closure summary" : "Decision note (required when returning)"}
          <textarea value={note} required={canRequest} onChange={(event) => setNote(event.target.value)} />
        </label>
        {error && <p role="alert" className="lead-error">{error}</p>}
        <div className="financial-actions">
          {canDecide && <button type="submit" value="RETURNED">Return for follow-up</button>}
          <button type="submit" className="lead-primary" value={canRequest ? "REQUESTED" : "APPROVED"}>{canRequest ? "Request project closure" : "Approve closure"}</button>
        </div>
      </form>}
      {!!closure?.history.length && <AuditTrail entries={closure.history.map(({ action, actorId, at, note: reason }) => ({
        action: labels[action], actor: actorName(actorId), timestamp: new Date(at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }), note: reason,
      }))} />}
    </section>
  );
}

function actorName(userId) {
  const user = mockDb.users.byId[userId];
  const employee = mockDb.employees.byId[user?.employeeId];
  return employee ? `${employee.firstName} ${employee.lastName}` : user?.email || userId;
}
