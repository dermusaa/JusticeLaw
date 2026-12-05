import { useState } from "react";
import useFetch from "../../hooks/useFetch.js";
import { api } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

export default function AdminUsers() {
  const { user: me } = useAuth();
  const { data, error, loading, reload } = useFetch(api.adminUsers);
  const [msg, setMsg] = useState(null);
  const toggle = async (u) => { setMsg(null); try { await api.adminSetUserActive(u.id, !u.isActive); reload(); } catch (e) { setMsg(e.message); } };
  if (loading) return <p className="muted">Loading...</p>;
  if (error) return <p className="notice notice--error">{error.message}</p>;
  return (
    <div className="stack"><h2 className="left">Users</h2>{msg && <p className="notice notice--error">{msg}</p>}
      <div className="table-wrap"><table className="table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Verified</th><th>Status</th><th></th></tr></thead>
        <tbody>{data.map((u) => (
          <tr key={u.id}><td>{u.firstName} {u.lastName}</td><td>{u.email}</td><td>{u.role}</td><td>{u.emailVerifiedAt ? "Yes" : "No"}</td><td>{u.isActive ? "Active" : "Disabled"}</td>
            <td>{u.id !== me.id && <button className="btn btn--ghost small" onClick={() => toggle(u)}>{u.isActive ? "Deactivate" : "Activate"}</button>}</td></tr>))}</tbody></table></div></div>
  );
}
