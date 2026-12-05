import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Field from "../components/Field.jsx";
import { api } from "../services/api.js";
import "../styles/auth.css";

export default function ResetPassword() {
  const token = useSearchParams()[0].get("token") || "";
  const [password, setPassword] = useState("");
  const [state, setState] = useState({ done: false, error: null, fields: {} });
  async function submit(e) {
    e.preventDefault();
    try { await api.resetPassword(token, password); setState({ done: true, error: null, fields: {} }); }
    catch (x) { setState({ done: false, error: x.message, fields: x.fields || {} }); }
  }
  if (state.done) return <section className="auth"><div className="card auth__card"><h1>Password updated</h1><Link to="/login" className="btn btn--gold">Sign In</Link></div></section>;
  return (
    <section className="auth"><form className="card auth__card" onSubmit={submit}>
      <h1>Reset Password</h1>
      <Field label="New password (12+ characters)" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={state.fields.password} required />
      {state.error && <p className="notice notice--error">{state.error}</p>}
      <button className="btn btn--gold">Update Password</button>
    </form></section>
  );
}
