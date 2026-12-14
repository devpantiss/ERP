import { useEffect, useId, useState } from "react";
import { Check, Download, Eye, FileText, Upload } from "lucide-react";
import SlidePanel from "../../components/common/SlidePanel";
import { changeDocumentation, documentationAccess, documentationFileType, readDocumentation, startupDocuments, watchDocumentation } from "./centerDocumentationStore";
import "./centerDocumentation.css";

const dateLabel = (date) => new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata",
}).format(new Date(date));

export default function CenterDocumentation({ project, center, user, onChange }) {
  const headingId = useId();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(null);
  const [message, setMessage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [upload, setUpload] = useState(null);
  const access = documentationAccess(project.id, center.id, user);

  useEffect(() => {
    let current = true;
    readDocumentation(project.id, center.id, user).then((result) => {
      if (current) {
        setData(result);
        setLoadError("");
      }
    }).catch(() => {
      if (current) setLoadError("The center’s documents could not be loaded. Try again.");
    }).finally(() => {
      if (current) setLoading(false);
    });
    return () => { current = false; };
  }, [project.id, center.id, user, revision]);

  useEffect(() => watchDocumentation((projectId) => {
    if (projectId === project.id) setRevision((value) => value + 1);
  }), [project.id]);

  async function save(kind, expectedVersion, file) {
    if (busy) return;
    setBusy(kind);
    setMessage(null);
    try {
      const result = await changeDocumentation({ projectId: project.id, centerId: center.id, kind, file, expectedVersion, user });
      setData(result);
      setUpload(null);
      setPreview(null);
      setMessage({ text: file ? "Document submitted for approval." : "Document approved." });
      if (result.startedAt) onChange();
    } catch (error) {
      setMessage({ error: true, text: error?.message || "Could not save the document. Try again." });
      setRevision((value) => value + 1);
    } finally {
      setBusy(null);
    }
  }

  if (!access.read) return null;

  const approved = startupDocuments.filter(([kind]) => data?.documents[kind]?.status === "APPROVED").length;
  const startText = data?.startedAt
    ? `Project started ${dateLabel(data.startedAt)}.`
    : approved === startupDocuments.length
      ? "All four plans for this center are approved."
      : "All four plans at each center require approval before a new project begins.";

  return (
    <section className="center-documentation" aria-labelledby={headingId}>
      <header className="center-docs-heading">
        <div>
          <h2 id={headingId}>Documentations</h2>
          <p>{startText}</p>
        </div>
        {data && <div className="center-docs-progress">
          <span>{approved} of {startupDocuments.length} approved at this center</span>
          <progress aria-label="Approved plans at this center" value={approved} max={startupDocuments.length} />
        </div>}
      </header>

      {loading && <p role="status">Loading center documents…</p>}
      {loadError && <div className="center-docs-error" role="alert">
        {loadError} <button type="button" onClick={() => setRevision((value) => value + 1)}>Retry</button>
      </div>}
      {message && <p role={message.error ? "alert" : "status"} className={message.error ? "center-docs-error" : "center-docs-notice"}>{message.text}</p>}

      {data && <div className="center-docs-grid">
        {startupDocuments.map(([kind, label]) => {
          const document = data.documents[kind];
          return <DocumentCard
            key={kind}
            label={label}
            document={document}
            disabled={Boolean(busy || loadError)}
            access={access}
            onReview={() => setPreview({ kind, label, document })}
            onUpload={() => setUpload({ kind, label, version: document?.version ?? null })}
            onApprove={() => save(kind, document.version)}
          />;
        })}
      </div>}

      {upload && <UploadDocument
        heading={upload.label}
        replacing={Boolean(upload.version)}
        busy={Boolean(busy)}
        error={message?.error && message.text}
        onClose={() => { if (!busy) { setMessage(null); setUpload(null); } }}
        onSubmit={(file) => save(upload.kind, upload.version, file)}
      />}
      {preview && <ReviewDocument
        {...preview}
        canApprove={access.approve && preview.document.status === "PENDING" && preview.document.version === data?.documents[preview.kind]?.version}
        busy={Boolean(busy)}
        error={message?.error && message.text}
        onClose={() => { if (!busy) { setMessage(null); setPreview(null); } }}
        onApprove={() => save(preview.kind, preview.document.version)}
      />}
    </section>
  );
}

function DocumentCard({ label, document, access, disabled, onReview, onUpload, onApprove }) {
  const status = document?.status === "APPROVED" ? "Approved" : document ? "Pending approval" : "Awaiting upload";
  return <article className="center-doc-card">
    <div className="center-doc-card-heading">
      <span className="center-doc-icon"><FileText size={20} aria-hidden="true" /></span>
      <span className="center-doc-status" data-status={document?.status}>{status}</span>
    </div>
    <h3>{label}</h3>
    <div className="center-doc-file">
      {document ? <>
        <p>{document.name}</p>
        <small>{document.approvedAt ? `Approved ${dateLabel(document.approvedAt)}` : `Submitted ${dateLabel(document.submittedAt)}`}</small>
      </> : <p>No file submitted</p>}
    </div>
    <div className="center-doc-actions">
      {document && <button type="button" disabled={disabled} onClick={onReview} aria-label={`View ${label}`}><Eye size={16} aria-hidden="true" />View document</button>}
      {access.submit && <button type="button" disabled={disabled} onClick={onUpload} aria-label={`${document ? "Replace" : "Upload"} ${label}`} data-primary={!document || undefined}>
        <Upload size={16} aria-hidden="true" />{document ? "Replace file" : "Upload document"}
      </button>}
      {access.approve && document?.status === "PENDING" && <button type="button" disabled={disabled} onClick={onApprove} aria-label={`Approve ${label}`} data-primary>
        <Check size={16} aria-hidden="true" />Approve
      </button>}
    </div>
  </article>;
}

function UploadDocument({ heading, replacing, busy, error, onClose, onSubmit }) {
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");
  return <SlidePanel open managedFocus portal title={`${replacing ? "Replace" : "Upload"} · ${heading}`} onClose={onClose} width="md">
    <form className="center-doc-form" onSubmit={(event) => { event.preventDefault(); if (file && !fileError) onSubmit(file); }}>
      <label>Document file
        <input type="file" accept=".pdf,.docx,.xlsx" required disabled={busy} onChange={(event) => {
          const next = event.target.files[0];
          setFile(next);
          try {
            if (next) documentationFileType(next);
            setFileError("");
          } catch (error) { setFileError(error.message); }
        }} />
      </label>
      <p>{replacing ? "The replacement will be sent for approval." : "PDF, Word, or Excel, up to 20 MB."}</p>
      {(fileError || error) && <p className="center-docs-error" role="alert">{fileError || error}</p>}
      <div className="center-doc-actions"><button type="submit" data-primary disabled={busy || !file || Boolean(fileError)}>{busy ? "Submitting…" : "Submit for approval"}</button></div>
    </form>
  </SlidePanel>;
}

function ReviewDocument({ label, document, canApprove, busy, error, onClose, onApprove }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const objectUrl = URL.createObjectURL(document.file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [document.file]);

  return <SlidePanel open managedFocus portal title={label} onClose={onClose} width="xl">
    <div className="center-doc-review">
      <div>
        <h4>{document.name}</h4>
        <p>Submitted {dateLabel(document.submittedAt)}</p>
        {document.approvedAt && <p>Approved {dateLabel(document.approvedAt)}</p>}
      </div>
      {url && document.type === "application/pdf" && <iframe src={url} title={`${label} preview`} tabIndex={-1} />}
      {error && <p className="center-docs-error" role="alert">{error}</p>}
      <div className="center-doc-actions">
        {url && <a href={url} download={document.name}><Download size={16} aria-hidden="true" />Download document</a>}
        {canApprove && <button type="button" disabled={busy} onClick={onApprove} data-primary><Check size={16} aria-hidden="true" />{busy ? "Approving…" : "Approve"}</button>}
      </div>
    </div>
  </SlidePanel>;
}
