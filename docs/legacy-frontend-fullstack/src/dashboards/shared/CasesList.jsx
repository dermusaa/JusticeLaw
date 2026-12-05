import { Link } from "react-router-dom";
import useFetch from "../../hooks/useFetch.js";
import { api } from "../../services/api.js";

export const StatusBadge = ({ status }) => <span className={`badge badge--${status.toLowerCase()}`}>{status.replace("_", " ")}</span>;

export default function CasesList({ base, showClient = false }) {
  const { data, error, loading } = useFetch(api.cases);
  if (loading) return <p className="muted">Loading cases...</p>;
  if (error) return <p className="notice notice--error">{error.message}</p>;
  if (!data.length) return <p className="muted">No cases yet.</p>;
  return (
    <div className="table-wrap"><table className="table">
      <thead><tr><th>Reference</th><th>Title</th>{showClient && <th>Client</th>}<th>Area</th><th>Status</th><th>Updated</th></tr></thead>
      <tbody>{data.map((c) => (
        <tr key={c.id}>
          <td><Link to={`${base}/${c.id}`}>{c.reference}</Link></td><td>{c.title}</td>
          {showClient && <td>{c.client.firstName} {c.client.lastName}</td>}
          <td>{c.practiceArea.name}</td><td><StatusBadge status={c.status} /></td><td>{new Date(c.updatedAt).toLocaleDateString()}</td>
        </tr>))}</tbody>
    </table></div>
  );
}
