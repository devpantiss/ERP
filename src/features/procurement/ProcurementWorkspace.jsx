import { HeadingSymbol } from "../../components/common/PageHeading";
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowUpRight, Building2, Clock3, PackageCheck, Plus, Search, ShoppingCart, Trash2 } from 'lucide-react';
import { mockDb } from '../../mock-db';
import { useAuthStore } from '../../stores/authStore';
import { applyRoleScope } from '../../services/mockApiClient';
import SlidePanel from '../../components/common/SlidePanel';
import { useProjectExecutionStore } from '../project-finance/projectExecutionStore';
import { indiaToday, money } from '../project-finance/projectFinanceModel';
import { useProcurementStore, procurementPermissions, scopedProcurements } from './procurementStore';
import { PROCUREMENT_CATEGORIES, PROCUREMENT_STATUSES, NEXT_STEPS, procurementTotal } from './procurementModel';
import '../../pages/ProjectLead/ProjectLead.css';
import '../../components/monitoring/monitoring.css';
import './procurement.css';

const actionLabel = {APPROVED:'Approve request',REJECTED:'Reject request',PROCESSING:'Start processing',ORDERED:'Record purchase order',RECEIVED:'Mark received'};
const emptyItem = () => ({id:crypto.randomUUID(),name:'',quantity:1,unitCost:''});
const displayDate = (date) => date ? new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'}).format(new Date(date.length === 10 ? `${date}T00:00:00+05:30` : date)) : 'Not recorded';
const personName = (id) => { const person = mockDb.employees.byId[id]; return person ? `${person.firstName} ${person.lastName}` : 'Not recorded'; };
function Status({value}) { return <span className={`lead-status procurement-status is-${value?.toLowerCase()}`}>{PROCUREMENT_STATUSES[value] || value}</span>; }

export default function ProcurementWorkspace() {
  const path = useLocation().pathname;
  const session = useAuthStore((state) => state.currentUser);
  const user = session || mockDb.users.byId[path.startsWith('/super-admin') ? 'USR-0001' : path.startsWith('/center-incharge') ? 'USR-0007' : 'USR-0002'];
  const {reviewer,requester} = procurementPermissions(user);
  const records = useProcurementStore((state) => state.records);
  const catalog = useProjectExecutionStore((state) => state.catalog);
  void catalog;
  const centers = applyRoleScope('centers',Object.values(mockDb.centers.byId),user);
  const requests = (reviewer || requester) ? scopedProcurements(records,user) : [];
  const [centerId,setCenterId] = useState('');
  const [status,setStatus] = useState('');
  const [search,setSearch] = useState('');
  const [panel,setPanel] = useState(null);
  const [draft,setDraft] = useState(null);
  const [selectedId,setSelectedId] = useState('');
  const [next,setNext] = useState('');
  const [details,setDetails] = useState({note:'',vendor:'',orderReference:''});
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const panelRef = useRef(null);
  const selected = requests.find((record) => record.id === selectedId);
  useEffect(() => {
    if (!panel) return;
    const trigger = document.activeElement;
    panelRef.current?.focus();
    return () => {if (trigger?.isConnected) trigger.focus();};
  },[panel]);
  const trapFocus = (event) => {
    if (event.key !== 'Tab') return;
    const controls = [...panelRef.current.querySelectorAll('button,input,select,textarea,a[href]')].filter((item) => !item.disabled);
    const first = controls[0],last = controls.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {event.preventDefault();last?.focus();}
    else if (!event.shiftKey && document.activeElement === last) {event.preventDefault();first?.focus();}
  };
  const scoped = requests.filter((record) => !centerId || record.centerId === centerId);
  const visible = scoped.filter((record) => (!status || record.status === status) && `${record.reference || record.id} ${record.itemName} ${personName(record.requestedByEmployeeId)} ${mockDb.centers.byId[record.centerId]?.name}`.toLowerCase().includes(search.trim().toLowerCase())).sort((a,b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const centerName = (id) => centers.find((center) => center.id === id)?.name || 'Center unavailable';
  const openRequest = () => {setDraft({centerId:centerId || centers[0]?.id || '',purpose:'',requiredOn:'',priority:'Normal',category:PROCUREMENT_CATEGORIES[0],items:[emptyItem()]});setError('');setPanel('create');};
  const openDetails = (record) => {setSelectedId(record.id);setError('');setNext('');setDetails({note:'',vendor:record.vendor || '',orderReference:record.orderReference || ''});setPanel('details');};
  const submit = (event) => {
    event.preventDefault();setError('');
    try { const record = useProcurementStore.getState().submit(draft,user);setNotice(`${record.reference} submitted to Super Admin for approval.`);setPanel(null); } catch (issue) {setError(issue.message || 'Unable to save the request.');}
  };
  const process = (event) => {
    event.preventDefault();setError('');
    try {useProcurementStore.getState().transition(selectedId,next,details,user);setNotice(`Request updated: ${PROCUREMENT_STATUSES[next]}.`);setNext('');setDetails({note:'',vendor:'',orderReference:''});} catch (issue) {setError(issue.message || 'Unable to update the request.');}
  };
  const patchItem = (id,key,value) => setDraft({...draft,items:draft.items.map((item) => item.id === id ? {...item,[key]:value} : item)});
  if (!reviewer && !requester) return <section className="lead-workspace lead-empty"><h1>Procurement unavailable</h1><p>Your role does not have access to procurement requests.</p></section>;
  return <section className="lead-workspace procurement-workspace">
    <header className="lead-header"><HeadingSymbol /><div><p className="lead-eyebrow">{reviewer ? 'Super Admin / Center operations' : 'Center operations / Procurement'}</p><h1>{reviewer ? 'Procurement Approvals' : 'Procurement Requests'}</h1><p>{reviewer ? 'Review center requirements, approve requests and track purchasing through delivery.' : 'Raise requirements for your center and follow each request from approval to delivery.'}</p></div>{requester && <button className="lead-primary" disabled={!centers.length} onClick={openRequest}><Plus size={16} />Raise request</button>}</header>
    <div className="procurement-summary">{[[ShoppingCart,'Requests',scoped.length],[Clock3,'Pending approval',scoped.filter((record) => record.status === 'SUBMITTED').length],[PackageCheck,'In progress',scoped.filter((record) => ['APPROVED','PROCESSING','ORDERED'].includes(record.status)).length],[Building2,'Estimated requested',money(scoped.filter((record) => record.status !== 'REJECTED').reduce((sum,record) => sum + record.estimatedAmount,0))]].map(([Icon,label,value]) => <div key={label}><Icon size={18} /><span>{label}<strong>{value}</strong></span></div>)}</div>
    {notice && <p className="lead-notice" role="status">{notice}</p>}
    <div className="lead-toolbar procurement-toolbar"><label>Training center<select aria-label="Filter by center" value={centerId} onChange={(event) => setCenterId(event.target.value)}><option value="">All assigned centers</option>{centers.map((center) => <option key={center.id} value={center.id}>{center.name}</option>)}</select></label><label>Status<select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{Object.entries(PROCUREMENT_STATUSES).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select></label><label className="lead-search"><Search size={16} /><input aria-label="Search procurement requests" placeholder="Search item, request, center or requester…" value={search} onChange={(event) => setSearch(event.target.value)} /></label></div>
    <div className="monitoring-table" tabIndex={0} role="region" aria-label="Center-wise procurement requests"><table><caption className="sr-only">Center-wise procurement requests and processing status</caption><thead><tr>{['Request / Items','Center / Project','Requested by','Estimated cost','Required by','Status','Action'].map((label) => <th scope="col" key={label}>{label}</th>)}</tr></thead><tbody>{visible.map((record) => <tr key={record.id}><td><strong>{record.reference || record.id}</strong><small>{record.itemName}</small></td><td>{centerName(record.centerId)}<small>{mockDb.projects.byId[record.projectId]?.name}</small></td><td>{personName(record.requestedByEmployeeId)}<small>{record.priority} priority</small></td><td>{money(record.estimatedAmount)}</td><td>{displayDate(record.requiredOn)}</td><td><Status value={record.status} /></td><td><button onClick={() => openDetails(record)}>{reviewer ? 'Review request' : 'Track request'}<ArrowUpRight size={14} /></button></td></tr>)}</tbody></table></div>
    {!visible.length && <div className="lead-empty"><ShoppingCart size={28} /><h2>No procurement requests found</h2><p>{search || status || centerId ? 'Adjust the center, status or search filters.' : requester ? 'Raise your first request for equipment, supplies or center requirements.' : 'Requests raised by centers and Project Heads in your vertical will appear here.'}</p>{(search || status || centerId) && <button onClick={() => {setSearch('');setStatus('');setCenterId('');}}>Clear filters</button>}</div>}
    <p className="lead-notice">Requests and processing history are saved in this browser. Approval records a purchasing decision; it does not make a payment or deduct the project budget.</p>
    <SlidePanel open={!!panel} onClose={() => setPanel(null)} title={panel === 'create' ? 'Raise procurement request' : selected?.reference || selected?.id || 'Request details'} width="2xl"><div ref={panelRef} className="procurement-panel" role="dialog" aria-modal="true" aria-label={panel === 'create' ? 'Raise procurement request' : 'Procurement request details'} tabIndex={-1} onKeyDown={trapFocus}>
      {panel === 'create' && draft && <form onSubmit={submit}><div className="procurement-form-grid"><label>Training center<select aria-label="Request center" required value={draft.centerId} onChange={(event) => setDraft({...draft,centerId:event.target.value})}>{centers.map((center) => <option key={center.id} value={center.id}>{center.name}</option>)}</select></label><label>Category<select aria-label="Category" value={draft.category} onChange={(event) => setDraft({...draft,category:event.target.value})}>{PROCUREMENT_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label><label>Required by<input type="date" min={indiaToday()} required value={draft.requiredOn} onChange={(event) => setDraft({...draft,requiredOn:event.target.value})} /></label><label>Priority<select aria-label="Priority" value={draft.priority} onChange={(event) => setDraft({...draft,priority:event.target.value})}>{['Normal','High','Urgent'].map((priority) => <option key={priority}>{priority}</option>)}</select></label></div><label className="procurement-purpose">Purpose / justification<textarea rows={3} required value={draft.purpose} onChange={(event) => setDraft({...draft,purpose:event.target.value})} placeholder="Explain the center requirement and intended use" /></label>
        <h3>Requested items</h3>{draft.items.map((item,index) => <fieldset className="procurement-item" key={item.id}><legend>Item {index + 1}</legend><label>Item name<input required value={item.name} onChange={(event) => patchItem(item.id,'name',event.target.value)} /></label><div className="procurement-form-grid"><label>Quantity<input type="number" min="1" step="1" required value={item.quantity} onChange={(event) => patchItem(item.id,'quantity',event.target.value)} /></label><label>Estimated unit cost (₹)<input type="number" min="0.01" step="0.01" required value={item.unitCost} onChange={(event) => patchItem(item.id,'unitCost',event.target.value)} /></label></div><div className="procurement-item-footer"><span>Line total · {money(procurementTotal([item]))}</span><button type="button" disabled={draft.items.length === 1} aria-label={`Remove item ${index + 1}`} onClick={() => setDraft({...draft,items:draft.items.filter((row) => row.id !== item.id)})}><Trash2 size={14} />Remove</button></div></fieldset>)}<button type="button" onClick={() => setDraft({...draft,items:[...draft.items,emptyItem()]})}><Plus size={14} />Add item</button><p className="procurement-total">Estimated total<strong>{money(procurementTotal(draft.items))}</strong></p>{error && <p className="lead-error" role="alert">{error}</p>}<footer><button type="button" onClick={() => setPanel(null)}>Cancel</button><button className="lead-primary">Submit for approval</button></footer></form>}
      {panel === 'details' && selected && <><div className="procurement-detail-header"><p>{centerName(selected.centerId)}</p><Status value={selected.status} /></div><p className="procurement-muted">{mockDb.projects.byId[selected.projectId]?.name}</p><dl className="procurement-facts"><div><dt>Requested by</dt><dd>{personName(selected.requestedByEmployeeId)}</dd></div><div><dt>Required by</dt><dd>{displayDate(selected.requiredOn)}</dd></div><div><dt>Category / Priority</dt><dd>{selected.category} · {selected.priority}</dd></div><div><dt>Estimated total</dt><dd>{money(selected.estimatedAmount)}</dd></div></dl><h3>Purpose</h3><p className="procurement-notes">{selected.purpose}</p><h3>Items</h3><ul className="procurement-detail-items">{selected.items.map((item,index) => <li key={index}><div>{item.name}<small>{item.quantity} × {money(item.unitCost)}</small></div><strong>{money(procurementTotal([item]))}</strong></li>)}</ul>{selected.orderReference && <p className="procurement-notes">Vendor · {selected.vendor}<br />Purchase order · {selected.orderReference}</p>}
        {reviewer && !!NEXT_STEPS[selected.status]?.length && <section className="procurement-processing"><h3>Approval & processing</h3>{!next ? <div className="procurement-actions">{NEXT_STEPS[selected.status].map((value) => <button key={value} className={value !== 'REJECTED' ? 'lead-primary' : ''} onClick={() => {setNext(value);setError('');}}>{actionLabel[value]}</button>)}</div> : <form onSubmit={process}><p>{actionLabel[next]}</p>{next === 'ORDERED' && <div className="procurement-form-grid"><label>Vendor<input required value={details.vendor} onChange={(event) => setDetails({...details,vendor:event.target.value})} /></label><label>Purchase order reference<input required value={details.orderReference} onChange={(event) => setDetails({...details,orderReference:event.target.value})} /></label></div>}<label>{next === 'REJECTED' ? 'Rejection reason' : 'Processing notes'}<textarea rows={3} required={next === 'REJECTED'} value={details.note} onChange={(event) => setDetails({...details,note:event.target.value})} /></label>{error && <p className="lead-error" role="alert">{error}</p>}<footer><button type="button" onClick={() => {setNext('');setError('');}}>Cancel action</button><button className="lead-primary">{actionLabel[next]}</button></footer></form>}</section>}
        <h3>Request history</h3>{selected.history.length ? <ol className="procurement-history">{selected.history.map((entry,index) => <li key={index}><strong>{PROCUREMENT_STATUSES[entry.status]}</strong><small>{personName(entry.employeeId)} · {displayDate(entry.at)}</small>{entry.note && <p>{entry.note}</p>}{entry.orderReference && <p>{entry.vendor} · {entry.orderReference}</p>}</li>)}</ol> : <p className="procurement-muted">Legacy request · Earlier action history was not recorded.</p>}<footer><button onClick={() => setPanel(null)}>Close details</button></footer></>}
      {panel === 'details' && !selected && <><p>This request is no longer available in your assigned scope.</p><button onClick={() => setPanel(null)}>Close details</button></>}
    </div></SlidePanel>
  </section>;
}
