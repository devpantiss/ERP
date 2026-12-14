import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Banknote, CircleAlert, Download, History, Plus, ReceiptText, Wallet } from "lucide-react";
import AuditTrail from "../../components/common/AuditTrail";
import SlidePanel from "../../components/common/SlidePanel";
import { mockDb, getRoleScopes } from "../../mock-db";
import { useAuthStore } from "../../stores/authStore";
import { useProjectExecutionStore } from "./projectExecutionStore";
import { trancheReleaseStatus, invoiceDeadlineFlag, money, projectExpenditure, projectActuals, usedProjectBudget, trancheInvoiceAuditEntries } from "./projectFinanceModel";
import "../../pages/ProjectLead/ProjectLead.css";
import "../../components/monitoring/monitoring.css";
import "./projectFinance.css";

export default function ProjectFinancialPanel({ projectId, financeQueue = false, invoiceOnly = false, showExpenditure = true }) {
  const path = useLocation().pathname;
  const session = useAuthStore((state) => state.currentUser);
  const user = session || mockDb.users.byId[path.startsWith("/super-admin") ? "USR-0001" : path.startsWith("/center-incharge") ? "USR-0007" : "USR-0002"];
  const scopes = getRoleScopes(user, mockDb);
  const vertical = scopes.roleCodes.includes("SUPER_ADMIN") && scopes.schoolIds.includes(mockDb.projects.byId[projectId]?.schoolId);
  const lead = scopes.roleCodes.includes("PROJECT_HEAD") && scopes.projectIds.includes(projectId);
  const plan = useProjectExecutionStore((state) => state.plans[projectId]);
  const invoices = useProjectExecutionStore((state) => state.invoices);
  const expenses = useProjectExecutionStore((state) => state.expenses[projectId]);
  const [auditId, setAuditId] = useState(null);
  const [panel, setPanel] = useState(null);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);
  useEffect(() => {
    if (!panel) return;
    const trigger = document.activeElement;
    formRef.current?.querySelector("input, select, button")?.focus();
    return () => { if (trigger?.isConnected) trigger.focus(); };
  }, [panel]);
  const containFocus = (event) => {
    if (event.key !== "Tab") return;
    const controls = [...formRef.current.querySelectorAll("input, select, button, textarea")].filter((element) => !element.disabled && element.tabIndex >= 0);
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  };
  const used = usedProjectBudget(mockDb, projectId, expenses || []);
  const expenditure = showExpenditure ? projectExpenditure(mockDb, projectId, expenses).sort((left, right) => (right.paidOn || "").localeCompare(left.paidOn || "")) : [];
  const actuals = projectActuals(mockDb, projectId);
  const project = mockDb.projects.byId[projectId];
  const open = (type, tranche) => { setAuditId(null); setPanel({ type, tranche }); setError(""); setDraft(type === "expense" ? { amount: "", description: "", paidOn: "" } : { reference: "", file: null }); };
  const save = async (event) => {
    event.preventDefault(); setError(""); setSaving(true);
    try {
      const store = useProjectExecutionStore.getState();
      if (panel.type === "expense") store.recordExpense(projectId, draft, user);
      else {
        let attachment;
        if (draft.file) {
          if (draft.file.size > 2 * 1024 * 1024) throw new Error("Choose an attachment smaller than 2 MB.");
          const url = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error("Could not read the invoice attachment.")); reader.readAsDataURL(draft.file); });
          attachment = { name: draft.file.name, url };
        }
        store.raiseInvoice(projectId, panel.tranche.id, panel.type, { reference: draft.reference, attachment }, user);
      }
      setMessage(panel.type === "vertical" ? "Tranche invoice submitted to the Finance queue." : panel.type === "lead" ? "Tranche invoice raised to the Vertical Head." : "Project financial records saved."); setPanel(null);
    } catch (issue) { setError(issue.message); } finally { setSaving(false); }
  };
  const filteredTranches = (plan?.tranches || []).filter((tranche) => !financeQueue || invoices[`${projectId}:${tranche.id}`]?.financeSubmittedAt);
  const auditTranche = filteredTranches.find((tranche) => tranche.id === auditId);
  const auditInvoice = auditTranche ? invoices[`${projectId}:${auditTranche.id}`] : null;
  const closed = project?.status === "CLOSED" || project?.status === "CANCELLED";

  return <div className="lead-workspace project-financial-overview" aria-label="Project financials">
    {message && <p className="lead-notice" role="status">{message}</p>}
    {!financeQueue && !invoiceOnly && <>
      <ProjectBudgetPanel plan={plan} used={used} />
      {showExpenditure && <section className="financial-project" aria-labelledby="project-expenditure-heading">
        <header className="financial-section-title"><div><h2 id="project-expenditure-heading">Expenditure</h2><p>Paid vendor invoices, reimbursements, salaries, and recorded project expenses.</p></div>
          {vertical && plan && !closed && <button type="button" onClick={() => open("expense")}><Plus size={15} />Record expense</button>}
        </header>
        {expenditure.length ? <div className="monitoring-table"><table>
          <caption className="sr-only">Project expenditure</caption>
          <thead><tr>{["Description", "Type", "Paid on", "Amount"].map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{expenditure.map((row) => <tr key={`${row.type}:${row.id}`}><td>{row.description}</td><td>{row.type}</td><td>{row.paidOn || "—"}</td><td>{money(row.amount)}</td></tr>)}</tbody>
        </table></div> : <p className="lead-notice">No paid expenditure recorded.</p>}
      </section>}
    </>}
    <section className="financial-project financial-invoice-panel" aria-labelledby="project-invoices-heading">
      <header className="financial-section-title">
        <div>
          <h2 id="project-invoices-heading">{financeQueue ? project?.name : "Invoices"}</h2>
          <p>{financeQueue ? "Tranche invoices submitted to Finance." : "Payment tranches, release conditions, and pending handoffs."}</p>
        </div>
        {!!filteredTranches.length && <span className="financial-status">{filteredTranches.length} {filteredTranches.length === 1 ? "tranche" : "tranches"}</span>}
      </header>
      {filteredTranches.length ? (
        <div className="monitoring-table financial-invoices">
          <table role="table">
            <caption className="sr-only">Tranche invoices</caption>
            <thead role="rowgroup"><tr role="row">
              {["Tranche", "Amount", "Current stage", "Next deadline", "Actions"].map((label) => (
                <th role="columnheader" scope="col" key={label}>{label}</th>
              ))}
            </tr></thead>
            <tbody role="rowgroup">
              {filteredTranches.map((tranche) => {
                const invoice = invoices[`${projectId}:${tranche.id}`] || {};
                const release = trancheReleaseStatus(tranche, actuals);
                const flag = !closed && invoiceDeadlineFlag(tranche, invoice, undefined, Number(plan.warningDays));
                const stage = invoice.financeSubmittedAt ? "Submitted to Finance" : invoice.leadRaisedAt ? "Awaiting Vertical Head" : "Awaiting Project Head";
                const action = lead && !invoice.leadRaisedAt ? "lead" : vertical && invoice.leadRaisedAt && !invoice.financeSubmittedAt ? "vertical" : null;
                const dueOn = invoice.financeSubmittedAt || closed ? null : invoice.leadRaisedAt ? tranche.financeDueOn : tranche.leadDueOn;
                return (
                  <tr role="row" key={tranche.id}>
                    <th role="rowheader" scope="row" className="financial-invoice-tranche">
                      <strong>{tranche.label}</strong>
                      <small className="financial-release" data-ready={release.met || undefined}>{release.label}</small>
                    </th>
                    <td role="cell" className="financial-invoice-amount">
                      <span className="financial-mobile-label" aria-hidden="true">Amount</span>
                      {money(tranche.amount)}
                    </td>
                    <td role="cell">
                      <span className="financial-mobile-label" aria-hidden="true">Current stage</span>
                      <span className="financial-status" data-tone={invoice.financeSubmittedAt ? "success" : invoice.leadRaisedAt ? "handoff" : undefined}>{stage}</span>
                    </td>
                    <td role="cell">
                      <span className="financial-mobile-label" aria-hidden="true">Next deadline</span>
                      {dueOn ? <time dateTime={dueOn}>{formatInvoiceDate(dueOn)}</time> : "—"}
                      {flag && <small className="financial-deadline-note" data-tone={flag.severity === "Deadline missed" ? "danger" : "warning"}>
                        <CircleAlert size={13} aria-hidden="true" />{flag.detail}
                      </small>}
                    </td>
                    <td role="cell" className="financial-invoice-actions-cell">
                      <div className="financial-invoice-actions">
                        <button type="button" onClick={() => setAuditId(tranche.id)} aria-label={`Audit trail for ${tranche.label}`}><History size={15} aria-hidden="true" />Audit trail</button>
                        {!financeQueue && !closed && action && (
                          <button type="button" className="lead-primary" disabled={!release.met} onClick={() => open(action, tranche)}>
                            <ReceiptText size={15} aria-hidden="true" />{action === "lead" ? "Raise invoice" : "Send to Finance"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="financial-empty">
          <ReceiptText size={22} aria-hidden="true" />
          <p>{financeQueue ? "No tranche invoices submitted to Finance for this project." : "No payment tranches configured."}</p>
        </div>
      )}
    </section>
    {auditTranche && (
      <SlidePanel open managedFocus portal onClose={() => setAuditId(null)} title="Invoice — Audit Trail" width="md">
        <InvoiceAuditDetails tranche={auditTranche} invoice={auditInvoice} actuals={actuals} vertical={vertical} />
      </SlidePanel>
    )}
    <SlidePanel open={!!panel} onClose={() => { if (!saving) setPanel(null); }} title={panel?.type === "expense" ? "Record project expense" : panel?.type === "lead" ? "Raise invoice to Vertical Head" : "Raise invoice to Finance"} width="2xl">
      {panel && <form ref={formRef} role="dialog" aria-modal="true" aria-label={panel.type === "expense" ? "Record project expense" : "Raise tranche invoice"} onKeyDown={containFocus} onSubmit={save} className="financial-form">{panel.type === "expense" ? <><label>Expense description<input required value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label><label>Amount paid (₹)<input type="number" min="0.01" step="0.01" required value={draft.amount} onChange={(event) => setDraft({ ...draft, amount: event.target.value })} /></label><label>Payment date<input type="date" required value={draft.paidOn} onChange={(event) => setDraft({ ...draft, paidOn: event.target.value })} /></label><p className="lead-notice">Record a paid expense not already present in the invoice or reimbursement records.</p></> : <><p>{panel.tranche.label} · {money(panel.tranche.amount)}</p><label>Invoice reference<input required value={draft.reference} onChange={(event) => setDraft({ ...draft, reference: event.target.value })} /></label><label>Invoice attachment (optional)<input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(event) => setDraft({ ...draft, file: event.target.files?.[0] })} /></label><p className="lead-notice">This records the invoice handoff in the ERP. Files up to 2 MB.</p></>}{error && <p className="lead-error" role="alert">{error}</p>}<footer className="financial-actions"><button type="button" onClick={() => setPanel(null)} disabled={saving}>Cancel</button><button className="lead-primary" disabled={saving}>{saving ? "Saving…" : panel.type === "vertical" ? "Submit to Finance" : panel.type === "lead" ? "Raise invoice" : "Save"}</button></footer></form>}
    </SlidePanel>
  </div>;
}

function ProjectBudgetPanel({ plan, used }) {
  const allotted = Number(plan?.budget);
  const configured = Number.isFinite(allotted) && allotted > 0;
  const remaining = configured ? allotted - used : null;
  const overBudget = remaining < 0;
  const metrics = [
    { label: "Allotted budget", value: configured ? money(allotted) : "Not configured", icon: Wallet },
    { label: "Budget used", value: money(used), icon: ReceiptText },
    { label: "Remaining budget", value: configured ? money(remaining) : "Not configured", icon: Banknote, tone: configured ? overBudget ? "danger" : "success" : undefined },
  ];

  return (
    <section className="financial-project financial-budget-panel" aria-labelledby="project-budget-heading">
      <header className="financial-section-title">
        <div><h2 id="project-budget-heading">Budget</h2><p>Allocated funds, spending, and remaining balance.</p></div>
        {plan?.demo && <span className="financial-status">Sample plan</span>}
      </header>
      <dl className="financial-budget-grid">
        {metrics.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="financial-budget-card" data-tone={tone}>
            <dt><span className="financial-budget-icon"><Icon size={18} aria-hidden="true" /></span>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {configured ? (
        <div className="financial-utilization" data-tone={overBudget ? "danger" : undefined}>
          <div><span>Budget utilization</span><strong>{(used / allotted * 100).toFixed(1)}% used</strong></div>
          <progress className="financial-budget-progress" aria-label="Budget utilization" value={Math.max(0, Math.min(used, allotted))} max={allotted} />
          {overBudget && <p>Over budget by {money(-remaining)}</p>}
        </div>
      ) : <p className="lead-notice">No budget allocation was recorded for this project.</p>}
    </section>
  );
}

const invoiceDateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});

function formatInvoiceDate(date) {
  if (!date) return "—";
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? date : invoiceDateFormatter.format(parsed);
}

function InvoiceAuditDetails({ tranche, invoice, actuals, vertical }) {
  const conditions = trancheReleaseStatus(tranche, actuals).conditions;
  const attachments = [["Project Head invoice", invoice?.leadAttachment], ["Finance invoice", invoice?.financeAttachment]]
    .filter(([, attachment]) => attachment);

  return (
    <div className="space-y-5 financial-audit">
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <p className="text-sm font-semibold text-white">{tranche.label}</p>
        <p className="mt-1 break-words text-xs text-slate-400">{money(tranche.amount)}{(invoice?.financeReference || invoice?.leadReference) && ` · ${invoice.financeReference || invoice.leadReference}`}</p>
      </div>
      <AuditTrail entries={trancheInvoiceAuditEntries(invoice, invoiceActor)} tone={vertical ? "red" : "violet"} />
      <details className="financial-audit-details">
        <summary>Tranche details</summary>
        <div>
          <h4>Handoff deadlines</h4>
          <dl className="financial-audit-deadlines">
            <div><dt>Project Head</dt><dd>{formatInvoiceDate(tranche.leadDueOn)}</dd></div>
            <div><dt>Finance handoff</dt><dd>{formatInvoiceDate(tranche.financeDueOn)}</dd></div>
          </dl>
        </div>
        <div>
          <h4>Release conditions</h4>
          {conditions.length ? <ul className="financial-audit-conditions">
            {conditions.map((condition, index) => (
              <li key={index}>
                <div><strong className="financial-capitalize">{condition.phase}</strong><span>{condition.actual} of {condition.target}{condition.dueOn ? ` · Due ${formatInvoiceDate(condition.dueOn)}` : ""}</span></div>
                <span className="financial-status" data-tone={condition.met ? "success" : undefined}>{condition.met ? "Met" : "Pending"}</span>
              </li>
            ))}
          </ul> : <p className="lead-notice">Release conditions not recorded.</p>}
        </div>
      </details>
      {!!attachments.length && <section aria-label="Invoice attachments">
        <h4>Attachments</h4>
        <ul className="financial-audit-attachments">{attachments.map(([label, attachment]) => (
          <li key={label}><a href={attachment.url} download={attachment.name}><Download size={15} aria-hidden="true" />Download {label}</a></li>
        ))}</ul>
      </section>}
    </div>
  );
}

function invoiceActor(actorId) {
  const user = mockDb.users.byId[actorId];
  const employee = mockDb.employees.byId[user?.employeeId];
  return employee ? `${employee.firstName} ${employee.lastName}` : user?.name;
}
