// Case view for every role. Staff (lawyer/admin) also see internal notes and edit tools.
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import useFetch from "../../hooks/useFetch.js";
import { api } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { StatusBadge } from "./CasesList.jsx";

const STATUSES = ["INTAKE", "EVALUATION", "ACTIVE", "ON_HOLD", "CLOSED"];

export default function CaseDetail({ backTo }) {
  const { id } = useParams();
  const { user } = useAuth();
  const staff = user.role !== "CLIENT";
  const { data: c, error, loading, reload } = useFetch(() => api.caseById(id), [id]);
  const [update, setUpdate] = useState({ message: "", visibleToClient: true });
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState(null);

  const run = async (fn, after) => { setMsg(null); try { await fn(); after?.(); reload(); } catch (e) { setMsg(e.message); } };

  if (loading) return <p className="muted">Loading...</p>;
  if (error) return <><p className="notice notice--error">{error.message}</p><Link to={backTo}>Back</Link></>;
  return (
    <div className="stack">
      <Link to={backTo} className="muted">&larr; All cases</Link>
      <div className="card">
        <p className="eyebrow">{c.reference} · {c.practiceArea.name}</p>
        <h2 className="left">{c.title}</h2><p className="muted">{c.summary}</p>
        <p><StatusBadge status={c.status} /> &nbsp; Lawyer: {c.lawyer ? `${c.lawyer.user.firstName} ${c.lawyer.user.lastName}` : "Not assigned"} &nbsp; Client: {c.client.firstName} {c.client.lastName}</p>
        {staff && <label className="field inline">Status
          <select className="inline-select" value={c.status} onChange={(e) => run(() => api.setCaseStatus(id, e.target.value))}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>}
      </div>
      {msg && <p className="notice notice--error">{msg}</p>}
      <div className="card"><h3>Timeline</h3>
        {c.updates.length === 0 && <p className="muted">No updates yet.</p>}
        <ul className="timeline">{c.updates.map((u) => (
          <li key={u.id}><strong>{new Date(u.createdAt).toLocaleString()}</strong> · {u.author.firstName} {u.author.lastName}
            {staff && !u.visibleToClient && <span className="badge badge--on_hold">internal</span>}<p>{u.message}</p></li>))}</ul>
        {staff && <form className="form" onSubmit={(e) => { e.preventDefault(); run(() => api.addCaseUpdate(id, update), () => setUpdate({ message: "", visibleToClient: true })); }}>
          <label className="field"><span>Add update</span><textarea rows="3" value={update.message} onChange={(e) => setUpdate({ ...update, message: e.target.value })} required /></label>
          <label><input type="checkbox" checked={update.visibleToClient} onChange={(e) => setUpdate({ ...update, visibleToClient: e.target.checked })} /> Visible to client</label>
          <button className="btn btn--gold">Post Update</button></form>}
      </div>
      {staff && <div className="card"><h3>Internal Notes</h3><p className="muted">Never shown to clients.</p>
        <ul className="timeline">{c.notes.map((n) => <li key={n.id}><strong>{new Date(n.createdAt).toLocaleString()}</strong> · {n.author.firstName}<p>{n.body}</p></li>)}</ul>
        <form className="form" onSubmit={(e) => { e.preventDefault(); run(() => api.addCaseNote(id, note), () => setNote("")); }}>
          <label className="field"><span>Add note</span><textarea rows="3" value={note} onChange={(e) => setNote(e.target.value)} required /></label>
          <button className="btn btn--ghost">Save Note</button></form></div>}
    </div>
  );
}
