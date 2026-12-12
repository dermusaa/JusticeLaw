import { useEffect, useState } from "react";
import { api } from "../api/client.js";

export default function PrivateFiles({ cases, admin = false }) {
  const [caseId, setCaseId] = useState("");
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    api.documents().then(files => { if (active) setRows(files); })
      .catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, []);
  async function run(task) {
    setBusy(true);
    setError("");
    setNotice("");
    try { await task(); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  const act = (row, action) => run(async () => {
    if (action === "delete" && !window.confirm("Hide this version from all participants? Administrators can restore it.")) return;
    const updated = await api.documentAction(row.id, action);
    setRows(old => old.map(r => r.id === updated.id ? updated : r));
  });
  return <section className="panel">
    {cases.length > 0 && <form className="field" onSubmit={event => {
      event.preventDefault();
      const form = event.currentTarget;
      const values = new FormData(form);
      run(async () => {
        const file = values.get("pdf");
        if (file.size > 2097152) throw new Error("Choose a PDF up to 2 MiB.");
        const row = await api.upload(values.get("case"), file, values.get("previous"));
        setRows(old => [row, ...old]);
        form.reset(); setCaseId("");
        setNotice("Document uploaded.");
      });
    }}>
      <label htmlFor="file-case">Share with the case participants and administrators</label>
      <select required name="case" id="file-case" value={caseId} onChange={e => setCaseId(e.target.value)}>
        <option value="" disabled>Choose a case</option>
        {cases.map(row => <option value={row.id} key={row.id}>{row.title} ({row.reference || row.id})</option>)}
      </select>
      <label htmlFor="previous">Document version</label>
      <select id="previous" name="previous" key={caseId} defaultValue="">
        <option value="">New document</option>
        {rows?.filter(r => !r.deletedAt && r.caseId === caseId && !rows.some(n => n.previousId === r.id)).map(r =>
          <option key={r.id} value={r.id}>Update {r.originalName} (v{r.version})</option>)}
      </select>
      <label htmlFor="pdf">PDF up to 2 MiB</label>
      <input required id="pdf" name="pdf" type="file" accept="application/pdf" />
      <button className="btn btn-gold btn-sm" disabled={busy || !rows}>Upload document</button>
    </form>}
    {error && <p role="alert" className="err">{error}</p>}
    <p role="status">{busy ? "Working..." : notice || (!rows && !error ? "Loading documents..." : "")}</p>
    <button className="link" disabled={busy} onClick={() => run(async () => setRows(await api.documents()))}>Refresh scan status</button>
    {rows?.length === 0 && <p>No documents.</p>}
    {rows?.map(row => <p key={row.id} className="top-gap" style={{ overflowWrap: "anywhere" }}>
      {row.case.title} &middot; {new Date(row.createdAt).toLocaleDateString()} &middot; {row.sizeBytes} bytes<br />
      {row.originalName} &middot; v{row.version} &middot; {row.deletedAt ? "Deleted" : row.scanState}<br />
      {admin && <>
        {row.held ? "On hold" : row.retainUntil ? "Retain until " + new Date(row.retainUntil).toLocaleDateString() : "Retention unset"}{" "}
        <button className="link" disabled={busy} onClick={() => act(row, row.held ? "release" : "hold")}>{row.held ? "Release hold" : "Hold"}</button>{" "}
        <button className="link" disabled={busy || (!row.deletedAt && (row.held || !row.retainUntil || new Date(row.retainUntil) > new Date()))}
          onClick={() => act(row, row.deletedAt ? "restore" : "delete")}>{row.deletedAt ? "Restore" : "Delete version"}</button><br />
      </>}
      {!row.deletedAt && row.scanState === "CLEAN" && <button className="link" disabled={busy} onClick={() => run(async () => {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(await api.download(row.id));
        link.download = row.originalName;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      })}>Download {row.originalName}</button>}
    </p>)}
  </section>;
}
