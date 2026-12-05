import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import Field from "../components/Field.jsx";
import { useAuth, homeFor } from "../context/AuthContext.jsx";
import "../styles/auth.css";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit(e) {
    e.preventDefault(); setBusy(true); setError(null);
    try { const user = await login(form); navigate(from || homeFor(user.role), { replace: true }); }
    catch (err) { setError(err.message); setBusy(false); }
  }
  return (
    <section className="auth"><form className="card auth__card" onSubmit={submit}>
      <h1>Client Portal</h1><p className="muted">Sign in to your account.</p>
      <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
      <div className="pw"><Field label="Password" type={show ? "text" : "password"} autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <button type="button" className="pw__toggle" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
      {error && <p className="notice notice--error" role="alert">{error}</p>}
      <button className="btn btn--gold" disabled={busy}>{busy ? "Signing in..." : "Sign In"}</button>
      <p className="auth__links"><Link to="/forgot-password">Forgot password?</Link><Link to="/register">Create account</Link></p>
    </form></section>
  );
}
