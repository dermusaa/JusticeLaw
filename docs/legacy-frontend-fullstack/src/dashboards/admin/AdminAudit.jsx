import useFetch from "../../hooks/useFetch.js";
import { api } from "../../services/api.js";

export default function AdminAudit() {
  const { data, error, loading } = useFetch(api.adminAudit);
  if (loading) return <p className="muted">Loading...</p>;
  if (error) return <p className="notice notice--error">{error.message}</p>;
  return (
    <div className="stack"><h2 className="left">Audit Log</h2>
      <div className="table-wrap"><table className="table"><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th></tr></thead>
        <tbody>{data.map((l) => <tr key={l.id}><td>{new Date(l.createdAt).toLocaleString()}</td><td>{l.actor?.email ?? "-"}</td><td>{l.action}</td><td>{l.entityType}</td></tr>)}</tbody></table></div></div>
  );
}
