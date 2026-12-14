import { useEffect, useState } from "react";
import { Download, Eye, Upload } from "lucide-react";
import SlidePanel from "../../components/common/SlidePanel";
import {
  CERTIFICATE_CHANNEL, batchCertificateAccess, batchEnrollments, issuedCertificate,
  readBatchCertificateDocuments, uploadBatchCertificate,
} from "../../utils/certificationDocuments";

export default function BatchCertificationRoster({ batchId, batchLabel, candidates, user }) {
  const { read, upload } = batchCertificateAccess(batchId, user);
  const [documents, setDocuments] = useState({});
  const [loading, setLoading] = useState(read);
  const [readError, setReadError] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [saving, setSaving] = useState(null);
  const [notice, setNotice] = useState("");
  const [previewId, setPreviewId] = useState(null);
  const [version, setVersion] = useState(0);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!read) return;
    let disposed = false;
    const urls = [];
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CERTIFICATE_CHANNEL) : null;
    if (channel) channel.onmessage = ({ data }) => { if (data === batchId) setVersion((value) => value + 1); };
    readBatchCertificateDocuments(batchId, user).then((records) => {
      if (disposed) return;
      setDocuments(Object.fromEntries(records.map((record) => {
        const url = URL.createObjectURL(record.file);
        urls.push(url);
        return [record.candidateId, { ...record, url }];
      })));
      setReadError("");
    }).catch(() => {
      if (!disposed) {
        setDocuments({});
        setReadError("Certificates could not be loaded from this browser.");
      }
    }).finally(() => { if (!disposed) setLoading(false); });
    return () => {
      disposed = true;
      channel?.close();
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [batchId, read, user, version]);

  async function uploadFile(event, candidateId) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || saving) return;
    setSaving(candidateId);
    setUploadError("");
    setNotice("");
    try {
      await uploadBatchCertificate({ batchId, candidateId, file, user });
      setVersion((value) => value + 1);
      setNotice(`${file.name} is available to the assigned Center Incharge.`);
    } catch (error) {
      setUploadError(error instanceof DOMException ? "The certificate could not be saved. Check browser storage and try again." : error.message);
    } finally {
      setSaving(null);
    }
  }

  const enrolled = new Set(batchEnrollments(batchId).map((row) => row.candidateId));
  const query = search.trim().toLowerCase();
  const rows = candidates.filter(({ id, name, candidateCode, demo }) =>
    (demo || enrolled.has(id)) && `${name} ${candidateCode}`.toLowerCase().includes(query));
  const preview = read && documents[previewId];

  return (
    <div className="lead-workspace mt-4 overflow-hidden rounded-2xl border border-white/10">
      <div className="flex flex-wrap items-end justify-between gap-3 px-4 py-3">
        <div>
          <h4 className="font-semibold">Batch certificates</h4>
          <p className="mt-1 text-sm text-slate-400">{batchLabel}{upload ? " · PDF, PNG or JPEG up to 10 MB per candidate" : ""}</p>
        </div>
        <label className="text-sm"><span className="sr-only">Search certificate candidates</span>
          <input type="search" placeholder="Search candidates" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
      </div>
      {readError && <p className="lead-error px-4" role="alert">{readError}</p>}
      {uploadError && <p className="lead-error px-4" role="alert">{uploadError}</p>}
      {notice && <p className="lead-notice px-4" role="status">{notice}</p>}
      {loading ? <p className="lead-notice px-4" role="status">Loading certificates…</p> : (
        <div className="monitoring-table">
          <table>
            <caption className="sr-only">Certificates for {batchLabel}</caption>
            <thead><tr><th scope="col">Candidate</th><th scope="col">Certification</th>{read && <th scope="col">Certificate file</th>}</tr></thead>
            <tbody>
              {rows.map((candidate) => {
                const document = read ? documents[candidate.id] : null;
                const issued = candidate.demo ? null : issuedCertificate(candidate.id, batchId);
                const certified = issued || (candidate.demo && candidate.trainingStatus === "Certified");
                return (
                  <tr key={candidate.id}>
                    <td><strong>{candidate.name}</strong><small>{candidate.candidateCode}</small></td>
                    <td>
                      <span className="lead-status">{certified ? "Certified" : document ? "Certificate uploaded" : "Pending"}</span>
                      {issued && <small>{issued.certificateNumber} · {issued.issuedOn}</small>}
                    </td>
                    {read && <td>
                      {document ? <>
                        <span className="break-all">{document.name}</span>
                        <small>Uploaded {new Date(document.uploadedAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</small>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <button type="button" onClick={() => setPreviewId(candidate.id)} aria-label={`View certificate for ${candidate.name}`}><Eye size={15} aria-hidden="true" /> View</button>
                          <a className="inline-flex min-h-11 items-center gap-2 underline" href={document.url} download={document.name} aria-label={`Download certificate for ${candidate.name}`}><Download size={15} aria-hidden="true" /> Download</a>
                        </div>
                      </> : <span className="text-sm text-slate-400">{candidate.demo ? "Sample only" : readError ? "Unavailable" : "Awaiting upload"}</span>}
                      {upload && !candidate.demo && <label className="mt-2 flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-current px-3 py-2 text-sm focus-within:outline focus-within:outline-2">
                        <Upload size={15} aria-hidden="true" />{saving === candidate.id ? "Uploading…" : document ? "Replace certificate" : "Upload certificate"}
                        <input className="sr-only" type="file" accept=".pdf,.png,.jpg,.jpeg" disabled={!!saving}
                          aria-label={`Upload certificate for ${candidate.name}`} onChange={(event) => uploadFile(event, candidate.id)} />
                      </label>}
                    </td>}
                  </tr>
                );
              })}
              {!rows.length && <tr><td colSpan={read ? 3 : 2}>{query ? "No candidates match your search." : "No enrolled candidates in this batch."}</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      {preview && <SlidePanel open managedFocus onClose={() => setPreviewId(null)} title={preview.name} width="3xl">
        {preview.type === "application/pdf" ?
          <iframe title={preview.name} src={preview.url} className="h-[75vh] w-full rounded-lg" tabIndex={-1} /> :
          <img src={preview.url} alt={preview.name} className="max-h-[75vh] w-full object-contain" />}
      </SlidePanel>}
    </div>
  );
}
