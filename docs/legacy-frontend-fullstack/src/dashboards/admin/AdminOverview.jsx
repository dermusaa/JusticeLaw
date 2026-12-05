import useFetch from "../../hooks/useFetch.js";
import { api } from "../../services/api.js";

export default function AdminOverview() {
  const { data, error } = useFetch(api.adminStats);
  if (error) return <p className="notice notice--error">{error.message}</p>;
  const s = data || {};
  return (
    <div className="stack"><h2 className="left">Admin Overview</h2>
      <div className="stats">
        <div><strong>{s.clients ?? "-"}</strong><span>Clients</span></div><div><strong>{s.lawyers ?? "-"}</strong><span>Lawyers</span></div>
        <div><strong>{s.activeCases ?? "-"}</strong><span>Active cases</span></div><div><strong>{s.newContacts ?? "-"}</strong><span>New contact requests</span></div>
      </div></div>
  );
}
