import { useState } from "react";
import { Download } from "lucide-react";
import SlidePanel from "../../components/common/SlidePanel";
import { categories, kitItems, saveBatchDocument } from "./batchDocuments";

function download(record) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(record.file);
  link.download = record.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export default function BatchDocumentPanel({ batchId, student, kind, user, record, editable, onClose, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (busy || !editable) return;
    const form = new FormData(event.currentTarget);
    const file = form.get("file");
    const values = { ...Object.fromEntries(form), items: form.getAll("items"), file: file?.name ? file : null };
    setBusy(true);
    setError("");
    try {
      const saved = await saveBatchDocument({ batchId, studentId: student.id, kind, values, user, version: record?.version });
      onSaved(saved);
    } catch (err) {
      setError(err.message || "Unable to save this document. Check browser storage and try again.");
      setBusy(false);
    }
  }

  return <SlidePanel open managedFocus portal title={categories[kind]} onClose={() => { if (!busy) onClose(); }}>
    <form className="bd-form" onSubmit={submit}>
      <header><h2>{student.name}</h2><p>{student.code}</p></header>
      <fieldset disabled={busy || !editable}>
        {kind === "ppe" && <>
          <fieldset>
            <legend>Items issued</legend>
            {kitItems.map(item => <label className="bd-check" key={item}>
              <input type="checkbox" name="items" value={item} defaultChecked={record?.items.includes(item)} />{item}
            </label>)}
          </fieldset>
          <label>Issue date<input required type="date" name="date" defaultValue={record?.date} /></label>
          <label>Kit size<select name="size" defaultValue={record?.size || ""}>
            <option value="">Not specified</option>
            {["XS", "S", "M", "L", "XL", "XXL", "3XL"].map(size => <option key={size}>{size}</option>)}
          </select></label>
        </>}
        {kind === "insurance" && <>
          <label>Policy number<input required name="policy" maxLength={100} defaultValue={record?.policy} /></label>
          <label>Insurer (optional)<input name="insurer" maxLength={120} defaultValue={record?.insurer} /></label>
        </>}
        {kind === "apaar" && <label>APAAR ID<input name="number" inputMode="numeric" autoComplete="off"
          required placeholder="12 digits" maxLength={14} defaultValue={record?.number} /></label>}
        {editable && (kind === "medical" || kind === "ppe") && <label>
          {kind === "ppe" ? "Proof image (optional)" : record ? "Replace medical certificate" : "Medical certificate"}
          <input type="file" name="file" required={kind === "medical"}
            accept={kind === "medical" ? ".pdf,.png,.jpeg,.jpg" : ".png,.jpeg,.jpg"} />
          <small>{kind === "medical" ? "PDF, PNG or JPEG" : "PNG or JPEG"} · Up to 10 MB</small>
        </label>}
      </fieldset>
      {record?.file && <button className="bd-file" type="button" onClick={() => download(record)}>
        <Download size={16} aria-hidden="true" />{record.name}
      </button>}
      {record && <p>Updated {new Date(record.updatedAt).toLocaleString("en-IN")}</p>}
      {editable && <p>Demo storage on this browser only. Use sample data.</p>}
      {error && <strong role="alert">{error}</strong>}
      <footer>
        <button type="button" disabled={busy} onClick={onClose}>{editable ? "Cancel" : "Close"}</button>
        {editable && <button className="bd-action" disabled={busy} type="submit">{busy ? "Saving…" : "Save record"}</button>}
      </footer>
    </form>
  </SlidePanel>;
}
