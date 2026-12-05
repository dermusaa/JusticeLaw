import { useState } from "react";
import { Link } from "react-router-dom";
import Field from "../components/Field.jsx";
import { api } from "../services/api.js";
import "../styles/auth.css";

export default function Register() {
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [state, setState] = useState({ busy: false, done: false, error: null, fields: {} });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setState({ busy: true, done: false, error: null, fields: {} });
    try { await api.register(form); setState({ busy: false, done: true, error: null, fields: {} }); }
    catch (err) { setState({ busy: false, done: false, error: err.message, fields: err.fields || {} }); }
  }
  if (state.done) return <section className="auth"><div className="card auth__card"><h1>Check your email</h1>
    <p className="muted">If the address is available, a verification link was sent. In this demo, emails are printed in the backend console.</p><Link to="/login" className="btn btn--gold">Go to Sign In</Link></div></section>;
  return (
    <section className="auth"><form className="card auth__card" onSubmit={submit} noValidate>
      <h1>Create Account</h1>
      <Field label="First name" value={form.firstName} onChange={set("firstName")} error={state.fields.firstName} autoComplete="given-name" required />
      <Field label="Last name" value={form.lastName} onChange={set("lastName")} error={state.fields.lastName} autoComplete="family-name" required />
      <Field label="Email" type="email" value={form.email} onChange={set("email")} error={state.fields.email} autoComplete="email" required />
      <Field label="Password (12+ characters)" type="password" value={form.password} onChange={set("password")} error={state.fields.password} autoComplete="new-password" required />
      {state.error && <p className="notice notice--error" role="alert">{state.error}</p>}
      <button className="btn btn--gold" disabled={state.busy}>{state.busy ? "Creating..." : "Create Account"}</button>
      <p className="auth__links"><Link to="/login">Already have an account?</Link></p>
    </form></section>
  );
}
