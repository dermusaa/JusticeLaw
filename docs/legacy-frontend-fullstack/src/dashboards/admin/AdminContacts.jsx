import useFetch from "../../hooks/useFetch.js";
import { api } from "../../services/api.js";

export default function AdminContacts() {
  const { data, error, loading, reload } = useFetch(api.adminContacts);
  if (loading) return <p className="muted">Loading...</p>;
  if (error) return <p className="notice notice--error">{error.message}</p>;
  return (
    <div className="stack"><h2 className="left">Contact & Consultation Requests</h2>
      {data.length === 0 && <p className="muted">No requests yet.</p>}
      {data.map((r) => (
        <article className="card" key={r.id}>
          <p className="eyebrow">{new Date(r.createdAt).toLocaleString()}</p>
          <h3>{r.subject}</h3>
          <p className="muted">{r.name} · {r.email}</p>
          {/* Rendered as text: React escapes any markup users submitted. */}
          <p>{r.message}</p>
          <select className="inline-select" value={r.status} onChange={async (e) => { await api.adminSetContactStatus(r.id, e.target.value); reload(); }}>
            <option value="NEW">NEW</option><option value="IN_PROGRESS">IN_PROGRESS</option><option value="RESOLVED">RESOLVED</option></select>
        </article>))}</div>
  );
}
