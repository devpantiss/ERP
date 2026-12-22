import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, Copy, KeyRound, MessageSquare, X } from "lucide-react";
import PageHeading from "../../components/common/PageHeading";
import { mockDb } from "../../mock-db";
import { useAuthStore } from "../../stores/authStore";
import { useAppStore } from "../../lms/store/useAppStore";
import { issueAccess } from "./issueAccess";
import { courses } from "../../lms/data/mock";
import { batches } from "../../lms/data/training";
import { accessibleBatches, enrolledStudents, smsDraft } from "./accessModel.js";
import "./studentAccess.css";

function currentAdmin() {
  const staff = useAuthStore.getState().currentUser;
  if (staff) return staff;
  const workspace = sessionStorage.getItem("staffWorkspace");
  if (workspace === "center-incharge") return mockDb.users.byId["USR-0007"];
  if (workspace === "super-admin") return mockDb.users.byId["USR-0001"];
  return null;
}

function Picker({ label, items, value, onChange }) {
  return <label>{label}<select value={value} onChange={e => onChange(e.target.value)}>
    {items.map(item => <option key={item.id} value={item.id}>{item.name || item.code}</option>)}
  </select></label>;
}

export default function StudentAccess() {
  const [params, setParams] = useSearchParams();
  const session = useAuthStore(s => s.currentUser);
  const user = session || currentAdmin();
  const available = accessibleBatches(user);
  const requested = params.get("batchId");
  const batch = requested ? available.find(b => b.id === requested) : available[0];
  if (!user || !available.length) return <PageHeading title="Student credentials" description="Sign in as Center Incharge or Super Admin to manage your assigned batches." />;
  if (!batch) return <div className="student-access">
    <PageHeading title="Batch unavailable" description="This batch is outside your assigned centers or no longer available." />
    <button className="justify-self-start underline" onClick={() => setParams({})}>View my batches</button>
  </div>;
  const projects = Object.values(mockDb.projects.byId).filter(p => available.some(b => b.projectId === p.id));
  const centers = Object.values(mockDb.centers.byId).filter(c => c.projectId === batch.projectId && available.some(b => b.centerId === c.id));
  const centerBatches = available.filter(b => b.centerId === batch.centerId);
  const roles = [...new Set(centerBatches.map(b => b.trade))].map(name => ({ id: name, name }));
  const select = batchId => setParams({ batchId });
  return <div className="student-access">
    <PageHeading eyebrow="Program oversight" title="Student credentials" description="Create LMS access after enrollment and share sign-in details privately." />
    <div className="access-pickers">
      <Picker label="Project" items={projects} value={batch.projectId} onChange={id => select(available.find(b => b.projectId === id).id)} />
      <Picker label="Center" items={centers} value={batch.centerId} onChange={id => select(available.find(b => b.centerId === id).id)} />
      <Picker label="Job role" items={roles} value={batch.trade} onChange={role => select(centerBatches.find(b => b.trade === role).id)} />
      <Picker label="Batch" items={centerBatches.filter(b => b.trade === batch.trade)} value={batch.id} onChange={select} />
    </div>
    <Roster key={batch.id} batch={batch} students={enrolledStudents(user, batch.id)} />
  </div>;
}

function Roster({ batch, students }) {
  const credentials = useAppStore(s => s.credentials);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState([]);
  const [active, setActive] = useState(null);
  const [passwords, setPasswords] = useState({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const courseId = batches.find(b => b.id === batch.id)?.courseId;
  const course = courses.find(c => c.id === courseId);
  const visible = students.filter(s => [s.name, s.phone, s.code, credentials[s.id]?.loginId].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const pending = visible.filter(s => !credentials[s.id]);
  const chosen = pending.filter(s => selected.includes(s.id));
  const created = students.filter(s => credentials[s.id]);
  const shared = created.filter(s => credentials[s.id].sharedAt).length;
  async function issue(rows, reset = false) {
    if (busy || !rows.length) return;
    if (reset && !window.confirm("Reset this password? The previous password will stop working.")) return;
    setBusy(true);
    setNotice("");
    try {
      const generated = await issueAccess({ rows, credentials, batch, reset, currentAdmin });
      setPasswords(prev => ({ ...prev, ...Object.fromEntries(generated.map(g => [g.student.id, g.password])) }));
      setSelected([]);
      setActive(rows[0]);
      setNotice("Copy each password before leaving this batch. You cannot view it again later.");
    } catch {
      setNotice("Could not save credentials. Check your session and browser storage, then try again.");
      setActive(null);
    } finally {
      setBusy(false);
    }
  }

  function confirmShared() {
    if (!enrolledStudents(currentAdmin(), batch.id).some(s => s.id === active.id)) return;
    const id = active.id;
    useAppStore.setState({ credentials: { ...credentials, [id]: { ...credentials[id], sharedAt: new Date().toISOString() } } });
    setPasswords(prev => ({ ...prev, [id]: undefined }));
    setActive(students.find(s => s.id !== id && passwords[s.id]) || null);
    setNotice("Handoff recorded. Passwords are cleared after confirmation.");
  }

  return <section className="access-roster">
    <div className="access-heading">
      <div><h2>{batch.code} · {batch.trade}</h2>
        {course && <p>LMS course · {course.title} ({course.jobRole})</p>}
        <p>{students.length} enrolled · {students.length - created.length} pending · {created.length - shared} ready · {shared} shared</p></div>
      <button className="access-primary" disabled={busy || !chosen.length} onClick={() => issue(chosen)}><KeyRound size={16} />{busy ? "Generating…" : `Generate selected (${chosen.length})`}</button>
    </div>
    <div className="access-tools">
      <label><input type="search" aria-label="Search students" placeholder="Search name, ID or phone" value={query} onChange={e => { setQuery(e.target.value); setSelected([]); }} /></label>
      <small>Demo accounts work in this browser only. SMS opens a draft.</small>
    </div>
    {!course && <p className="access-note">Attendance only · No LMS course is mapped to {batch.trade} yet.</p>}
    {notice && <p className="access-note" role="status">{notice}</p>}
    <div className="access-scroll"><table>
      <thead><tr><th><input type="checkbox" aria-label="Select all pending students" disabled={busy || !pending.length} checked={!!pending.length && pending.length === chosen.length} onChange={e => setSelected(e.target.checked ? pending.map(s => s.id) : [])} /></th>
        <th>Student<span className="access-mobile"> · Select pending</span></th><th>Phone</th><th>Enrolled</th><th>Access</th><th>Action</th></tr></thead>
      <tbody>{visible.map(s => {
        const credential = credentials[s.id];
        return <tr key={s.id}>
          <td><input type="checkbox" disabled={busy || !!credential} aria-label={`Select ${s.name}`} checked={selected.includes(s.id)} onChange={e => setSelected(e.target.checked ? [...selected, s.id] : selected.filter(id => id !== s.id))}/></td>
          <td><strong>{s.name}</strong><small>{s.code}</small></td><td>{s.phone || "No phone"}</td><td>{s.date || "—"}</td>
          <td><span className="access-status" data-ready={!!credential}>{credential?.sharedAt ? "Shared" : credential ? "Ready" : "Pending"}</span></td>
          <td><button disabled={busy} onClick={() => credential ? setActive(s) : issue([s])}>{credential?.sharedAt ? "Manage" : credential ? "Share" : "Generate"}</button></td>
        </tr>;
      })}</tbody>
    </table></div>
    {!visible.length && <p className="access-note">{students.length ? "No matching students." : "No eligible enrollments in this batch."}</p>}
    {active && <Handoff key={active.id} student={active} batch={batch} credential={credentials[active.id]} password={passwords[active.id]} busy={busy} onClose={() => setActive(null)} onReset={() => issue([active], true)} onConfirm={confirmShared} />}
  </section>;
}

function Handoff({ student, batch, credential, password, busy, onClose, onReset, onConfirm }) {
  const dialog = useRef(null);
  const [status, setStatus] = useState("");
  const [show, setShow] = useState(false);
  useEffect(() => { dialog.current.showModal(); }, []);
  const sms = smsDraft(student.phone, credential.loginId, location.origin);
  async function copy(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(label + " copied.");
    } catch { setStatus("Select the text and copy it manually."); }
  }
  return <dialog className="access-dialog" ref={dialog} aria-labelledby="access-title" onCancel={e => busy ? e.preventDefault() : onClose()}>
    <header><h2 id="access-title">{student.name}</h2><button aria-label="Close" disabled={busy} onClick={onClose}><X size={16}/></button></header>
    <p>{student.phone || "No phone recorded"} · {student.code}</p>
    <p>{batch.code} · {batch.trade}</p>
    <label>Student ID<input readOnly value={credential.loginId} onFocus={e => e.target.select()} /></label>
    <div>
      {sms && <a href={sms}><MessageSquare size={15}/>Draft SMS</a>}
      <button onClick={() => copy(`${location.origin}/lms-login\nStudent ID: ${credential.loginId}`, "Login details")}><Copy size={15}/>Copy login details</button>
    </div>
    {password && <>
      <label>Password<input type={show ? "text" : "password"} readOnly autoComplete="off" value={password} onFocus={e => e.target.select()} /></label>
      <div><button onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
        <button onClick={() => copy(password, "Password")}><Copy size={15}/>Copy password</button></div>
    </>}
    <p>Demo accounts work only in this browser. Send the ID in your messaging app and share the password separately. {password ? "Copy it before leaving the batch." : "Reset the password if a new one is needed."}</p>
    <p role="status">{status}</p>
    <footer>
      <button disabled={busy} onClick={() => { setShow(false); setStatus(""); onReset(); }}>Reset password</button>
      {!credential.sharedAt && <button className="access-primary" disabled={busy} onClick={onConfirm}><Check size={16}/>Mark as shared</button>}
    </footer>
  </dialog>;
}
