import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { useRecords } from "../data/useRecords.js";

export function Pager({ page, setPage, total, size = 6 }) {
  const pages = Math.max(1, Math.ceil(total / size));
  useEffect(() => { if (page > pages) setPage(pages); }, [page, pages]);
  if (pages === 1) return null;
  return <div className="pager">
    <button className="btn btn-outline btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
    <span>Page {page} of {pages}</span>
    <button className="btn btn-outline btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
  </div>;
}

export default function SecurityLog() {
  const [summary, setSummary] = useState();
  const [key, setKey] = useState("audit");
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [revision, setRevision] = useState(0);
  const result = useRecords(key, page, q, "", {}, revision, 20);
  useEffect(() => {
    let current = true;
    api.adminList("security").then(data => { if (current) setSummary(data); })
      .catch(e => { if (current) setSummary({ error: e.message }); });
    return () => { current = false; };
  }, [revision]);
  return <section className="panel">
    <h2>Security monitoring</h2>
    <button className="link" onClick={() => setRevision(n => n + 1)}>Refresh</button>
    {summary?.error ? <p role="alert">{summary.error}</p> : summary && <>
      <p>Administrators without MFA enrollment {summary.unenrolled}</p>
      <p>Audit retries pending {summary.audit.pending} · failed attempts {summary.audit.failures} · dropped {summary.audit.dropped}</p>
      <p>Local scanner {summary.scannerConfigured ? "configured" : "unconfigured"}</p>
      <h3>Last 24 hours</h3>
      {summary.events.map(e => <p key={e.action}>{e.action} · {e._count}</p>)}
      {!summary.events.length && <p>No monitored events</p>}
      <h3>Documents and mail</h3>
      {summary.files.map(e => <p key={e.scanState}>Documents · {e.scanState} · {e._count}</p>)}
      {summary.mail.map(e => <p key={e.state}>Mail · {e.state} · {e._count}</p>)}
    </>}
    <div className="field">
      <select aria-label="Log" value={key} onChange={e => { setPage(1); setQ(""); setKey(e.target.value); }}>
        <option value="audit">Audit log</option><option value="mail">Email delivery</option>
      </select>
      <input type="search" aria-label="Filter log" placeholder={key === "audit" ? "Actor, collection or action" : "Delivery state"}
        value={q} onChange={e => { setQ(e.target.value); setPage(1); }} />
    </div>
    {result.error && <p role="alert">{result.error}</p>}
    {result.busy ? <p role="status">Loading...</p> : result.rows.map(r => <p key={r.id} className="top-gap" style={{overflowWrap:"anywhere"}}>
      {new Date(r.createdAt).toLocaleString()} · {key === "audit" ? [r.actor, r.action, r.collection, r.entityId].join(" · ") :
        [r.state, r.attempts + " attempts", r.state === "QUEUED" ? new Date(r.dueAt).toLocaleString() : ""].join(" · ")}
    </p>)}
    <Pager page={page} total={result.total} size={20} setPage={setPage} />
  </section>;
}
