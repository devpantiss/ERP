import { useEffect, useId, useState } from "react";
import { LayoutGrid, Pencil, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { DOCUMENT_TABS } from "../../components/Sidebars/centerInchargeMenu";
import { FilterSelect, RosterStatus, TableToolbar } from "../candidate-roster/RosterControls";
import TableExportActions from "../../components/common/TableExportActions";
import PageHeading from "../../components/common/PageHeading";
import { mockDb } from "../../mock-db";
import { useAuthStore } from "../../stores/authStore";
import { useProjectExecutionStore } from "../project-finance/projectExecutionStore";
import { batchAccess, batchChannel, batchRoster, categories, isComplete, kitItems, readBatchDocuments } from "./batchDocuments";
import BatchDocumentPanel from "./BatchDocumentPanel";
import "./batchDocumentation.css";

const projectTabs = [{ kind: "all", label: "Overview", icon: LayoutGrid }, ...DOCUMENT_TABS];

function DocumentTabs({ tabs, active, onSelect, panelId }) {
  function navigate(event, index) {
    const next = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    event.currentTarget.parentElement.children[next].focus();
    onSelect(tabs[next]);
  }

  return <div className="bd-tabs" role="tablist" aria-label="Batch documentation">
    {tabs.map((tab, index) => {
      const Icon = tab.icon;
      const selected = active === tab.kind;
      return <button key={tab.kind} type="button" role="tab" id={`${panelId}-${tab.kind}`}
        aria-selected={selected} aria-controls={panelId} tabIndex={selected ? 0 : -1}
        onClick={() => onSelect(tab)} onKeyDown={event => navigate(event, index)}>
        <Icon size={17} aria-hidden="true" />{tab.label}
      </button>;
    })}
  </div>;
}

export default function BatchDocumentation({ kind, projectId, centerId, initialBatch, user }) {
  const navigate = useNavigate();
  const panelId = useId();
  const [projectTab, setProjectTab] = useState("all");
  const active = kind || projectTab;
  const session = useAuthStore(state => state.currentUser);
  const actor = user || session || mockDb.users.byId["USR-0007"];
  const [selected, setSelected] = useState(initialBatch);
  const batches = Object.values(mockDb.batches.byId).filter(batch =>
    (!projectId || batch.projectId === projectId) && (!centerId || batch.centerId === centerId) &&
    batchAccess(batch.id, actor).read);
  const batch = batches.find(item => item.id === selected) || batches[0];
  const closed = useProjectExecutionStore(state => state.closures[batch?.projectId]?.status === "APPROVED");
  const canManage = !projectId && Boolean(kind) && !closed && batchAccess(batch?.id, actor).edit;
  const centers = [...new Set(batches.map(item => item.centerId))];
  return <section className="batch-docs">
    {kind && <PageHeading eyebrow="Center Incharge" title="Batch documentation" />}
    {!batch ? <p>No assigned batches are available.</p> : <>
      <div className="bd-filters">
        <div>
          <h2>{kind ? mockDb.projects.byId[batch.projectId].name : "Batch documentation"}</h2>
          <p>{mockDb.centers.byId[batch.centerId].name} · {batch.trade || batch.code}</p>
        </div>
        {centers.length > 1 && <label>Center
          <select value={batch.centerId} onChange={event => setSelected(batches.find(item => item.centerId === event.target.value).id)}>
            {centers.map(id => <option key={id} value={id}>{mockDb.centers.byId[id].name}</option>)}
          </select>
        </label>}
        <label>Batch
          <select value={batch.id} onChange={event => setSelected(event.target.value)}>
            {batches.filter(item => item.centerId === batch.centerId).map(item => <option key={item.id} value={item.id}>{item.code}</option>)}
          </select>
        </label>
      </div>
      <div className="bd-roster">
        <DocumentTabs tabs={kind ? DOCUMENT_TABS : projectTabs} active={active} panelId={panelId}
          onSelect={tab => {
            if (tab.kind === active) return;
            if (kind) navigate(tab.path);
            else setProjectTab(tab.kind);
          }} />
        <div role="tabpanel" id={panelId} aria-labelledby={`${panelId}-${active}`} tabIndex={0}>
          <DocumentRoster key={`${actor.id}-${batch.id}`} batchId={batch.id} user={actor}
            editable={canManage} kind={active === "all" ? undefined : active} />
        </div>
      </div>
    </>}
  </section>;
}

function summary(record) {
  if (!record) return "Not added";
  if (record.kind === "ppe") return `${record.items.length} of ${kitItems.length} items issued`;
  if (record.kind === "insurance") return record.insurer || "Policy recorded";
  if (record.kind === "apaar") return `•••• •••• ${record.number.slice(-4)}`;
  return record.name;
}

function DocumentRoster({ batchId, user, editable, kind }) {
  const [records, setRecords] = useState(null);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [panel, setPanel] = useState(null);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    setPanel(null);
    setNotice("");
  }, [kind]);

  const students = batchRoster(batchId, user);
  const kinds = kind ? [kind] : Object.keys(categories);

  useEffect(() => {
    let current = true;
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(batchChannel) : null;
    if (channel) channel.onmessage = ({ data }) => {
      if (data === batchId) setRevision(value => value + 1);
    };
    readBatchDocuments(batchId, user).then(rows => {
      if (!current) return;
      const next = {};
      for (const row of rows) {
        next[row.studentId] ??= {};
        next[row.studentId][row.kind] = row;
      }
      setRecords(next);
      setError(false);
    }).catch(() => { if (current) setError(true); });
    return () => { current = false; channel?.close(); };
  }, [batchId, user, revision]);

  if (error) return <p role="alert">Unable to load batch documents. <button className="underline" onClick={() => setRevision(value => value + 1)}>Retry</button></p>;
  if (!records) return <p role="status">Loading batch records…</p>;
  if (!students.length) return <p>No students are enrolled in this batch yet.</p>;

  const batch = mockDb.batches.byId[batchId];
  const project = mockDb.projects.byId[batch.projectId].name;
  const center = mockDb.centers.byId[batch.centerId].name;
  const rows = students.map(student => {
    const statuses = kinds.map(key => documentStatus(records[student.id]?.[key]));
    const status = statuses.every(value => value === "Completed") ? "Completed"
      : statuses.every(value => value === "Pending") ? "Pending" : "Partial";
    return { ...student, project, center, batch: batch.code, status };
  });
  const count = rows.filter(row => row.status === "Completed").length;
  const query = search.trim().toLowerCase();
  const visible = rows.filter(row => {
    const matches = statusFilter === "Incomplete" ? row.status !== "Completed" : !statusFilter || row.status === statusFilter;
    return matches && `${row.name} ${row.code}`.toLowerCase().includes(query);
  });
  const columns = [
    { key: "name", header: "Student" },
    { key: "code", header: "Candidate Code" },
    { key: "project", header: "Project" },
    { key: "center", header: "Center" },
    { key: "batch", header: "Batch" },
    ...kinds.map(key => ({
      key, header: categories[key], exportValue: row => documentStatus(records[row.id]?.[key]),
    })),
  ];
  const headers = ["Student", "Project", "Batch", ...kinds.map(key => categories[key]), ...(kind ? ["Status", "Action"] : [])];

  function saved(record) {
    setRecords(current => ({ ...current, [record.studentId]: { ...current[record.studentId], [record.kind]: record } }));
    setNotice(`${categories[record.kind]} saved for ${panel.student.name}.`);
    setPanel(null);
  }

  return <>
    <TableToolbar searchTerm={search} onSearchChange={setSearch} searchPlaceholder="Search by student name or ID"
      resultCount={visible.length} onClear={() => { setSearch(""); setStatusFilter(""); }}>
      <FilterSelect label="Status" value={statusFilter} onChange={setStatusFilter}
        options={["Completed", "Incomplete", "Partial", "Pending"]} />
      <TableExportActions moduleName={categories[kind] || "Batch documentation"} fileName={`${batch.code}_${kind || "documentation"}`}
        columns={columns} rows={visible} company={{ name: "Pantiss ERP", logo: "/activity.png" }} />
      <span className="bd-progress">{count} of {students.length} complete</span>
    </TableToolbar>
    {notice && <p className="bd-note" role="status">{notice}</p>}
    <div className="max-h-[560px] overflow-auto">
      <table className={`w-full text-left text-sm ${kind ? "bd-detail" : "bd-matrix"}`}>
        <thead className="sticky top-0 z-10 bg-[var(--role-surface)] text-xs uppercase tracking-[0.16em] text-slate-500">
          <tr>{headers.map(header => <th key={header} scope="col" className="px-4 py-3 font-medium">{header}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-[var(--role-line)]">
          {visible.map(student => <tr key={student.id} className="align-top transition hover:bg-violet-500/[0.06]">
            <td className="px-4 py-4">
              <p className="font-medium text-white">{student.name}</p>
              <p className="mt-1 text-xs text-slate-500">{student.code}</p>
            </td>
            <td className="bd-context px-4 py-4 text-slate-300">
              <p>{project}</p>
              <p className="mt-1 text-xs text-slate-500">{center}</p>
            </td>
            <td className="bd-context px-4 py-4">
              <span className="whitespace-nowrap rounded-full border border-violet-400/20 bg-violet-500/10 px-2.5 py-1 text-xs font-semibold text-violet-200">{batch.code}</span>
            </td>
            {kinds.map(key => <DocumentCells key={key} kind={key} student={student}
              record={records[student.id]?.[key]} editable={editable} detailed={Boolean(kind)}
              onOpen={selection => { setNotice(""); setPanel(selection); }} />)}
          </tr>)}
          {!visible.length && <tr><td colSpan={headers.length} className="px-4 py-12 text-center text-sm text-slate-500">
            No students match these filters.
          </td></tr>}
        </tbody>
      </table>
    </div>
    {panel && <BatchDocumentPanel {...panel} batchId={batchId} user={user} editable={editable}
      onClose={() => setPanel(null)} onSaved={saved} />}
  </>;
}

function documentStatus(record) {
  return isComplete(record) ? "Completed" : record ? "Partial" : "Pending";
}

function DocumentCells({ kind, student, record, editable, detailed, onOpen }) {
  const Icon = record ? Pencil : Plus;
  const status = documentStatus(record);
  const action = !editable ? "View" : record ? "Edit" : kind === "medical" ? "Upload" : "Add";
  const label = `${action} ${categories[kind]} for ${student.name}`;
  const badge = <RosterStatus status={status} />;
  const open = () => onOpen({ student, kind, record });
  const available = editable || Boolean(record);

  if (detailed) return <>
    <td className="bd-summary px-4 py-4 text-slate-300">{summary(record)}</td>
    <td className="px-4 py-4">{badge}</td>
    <td className="px-4 py-4">{available && <button type="button" className="bd-action" aria-label={label} onClick={open}>{action}</button>}</td>
  </>;

  return <td className="px-4 py-4" data-label={categories[kind]}>
    {available ? <button type="button" className="bd-status"
      aria-label={`${label} · ${status}`} onClick={open}>
      {badge}{editable && <Icon size={13} aria-hidden="true" />}
    </button> : badge}
  </td>;
}
