import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Field from "../../components/Field.jsx";
import { api } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

export default function ProfileSettings() {
  const { user, setUser, clear } = useAuth();
  const navigate = useNavigate();
  const [p, setP] = useState({ firstName: user.firstName, lastName: user.lastName, phone: user.phone ?? "" });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [del, setDel] = useState("");
  const [msg, setMsg] = useState({});
  const act = (key, fn) => async (e) => {
    e.preventDefault();
    try { setMsg({ [key]: { ok: true, text: await fn() } }); } catch (x) { setMsg({ [key]: { ok: false, text: x.fields ? Object.values(x.fields).join(" ") : x.message } }); }
  };
  const Msg = ({ k }) => msg[k] && <p className={`notice ${msg[k].ok ? "notice--ok" : "notice--error"}`}>{msg[k].text}</p>;
  return (
    <div className="stack">
      <form className="card form" onSubmit={act("profile", async () => { const r = await api.updateProfile({ ...p, phone: p.phone || null }); setUser(r.user); return "Profile saved."; })}>
        <h3>Profile</h3>
        <Field label="First name" value={p.firstName} onChange={(e) => setP({ ...p, firstName: e.target.value })} />
        <Field label="Last name" value={p.lastName} onChange={(e) => setP({ ...p, lastName: e.target.value })} />
        <Field label="Phone" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} />
        <Msg k="profile" /><button className="btn btn--gold">Save</button></form>
      <form className="card form" onSubmit={act("pw", async () => { await api.changePassword(pw); clear(); navigate("/login"); return ""; })}>
        <h3>Change Password</h3>
        <Field label="Current password" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
        <Field label="New password (12+ characters)" type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
        <Msg k="pw" /><button className="btn btn--gold">Change Password</button></form>
      {user.role !== "ADMIN" && <form className="card form" onSubmit={act("del", async () => { await api.deleteAccount(del); clear(); navigate("/"); return ""; })}>
        <h3>Delete Account</h3><p className="muted">Deactivates and anonymizes your account. This cannot be undone.</p>
        <Field label="Confirm with your password" type="password" value={del} onChange={(e) => setDel(e.target.value)} />
        <Msg k="del" /><button className="btn btn--ghost">Delete My Account</button></form>}
    </div>
  );
}
