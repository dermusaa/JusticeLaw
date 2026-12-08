import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Icon, { Logo } from "../components/Icons.jsx";
import { ColumnsArt } from "../components/Art.jsx";
import { useAuth, homeFor } from "../data/auth.jsx";
import { DEMO_PASSWORD } from "../data/seed.js";
import { apiEnabled } from "../api/client.js";

// Demo build (GitHub Pages) shows one-click demo access. Set VITE_DEMO=false for a non-demo build.
const DEMO = import.meta.env.VITE_DEMO !== "false" && !apiEnabled;

function Shell({ children, sub = "Client Portal", text = "Secure access to your cases, documents, and updates." }) {
  return (
    <section className="auth">
      <div className="auth-left"><ColumnsArt /><div className="auth-brand"><Logo size={46} /><span className="portal-sub">{sub}</span><p>{text}</p></div></div>
      <div className="auth-right">{children}</div>
    </section>
  );
}

export function Login() {
  const { login } = useAuth(); const nav = useNavigate();
  const [v, setV] = useState({ email: "", password: "" }); const [show, setShow] = useState(false); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [remember, setRemember] = useState(true);
  const go = (email, password) => { setBusy(true); setErr(""); setTimeout(async () => { const r = await login(email, password); setBusy(false); r.ok ? nav(homeFor(r.user.role)) : setErr(r.error); }, apiEnabled ? 0 : 400); };
  const submit = (e) => { e.preventDefault(); if (!v.email.trim() || !v.password) return setErr("Please enter your email and password."); go(v.email, v.password); };
  return (
    <Shell>
      <div className="auth-stack"><form className="auth-card" onSubmit={submit} noValidate>
        <h1>Client Portal</h1>
        <div className="field"><label className="sr" htmlFor="l-email">Email Address</label><input id="l-email" type="email" placeholder="Email Address" autoComplete="username" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></div>
        <div className="field pw"><label className="sr" htmlFor="l-pw">Password</label><input id="l-pw" type={show ? "text" : "password"} placeholder="Password" autoComplete="current-password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} /><button type="button" className="eye" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} onClick={() => setShow(!show)}><Icon name={show ? "eyeoff" : "eye"} size={17} /></button></div>
        <div className="row-between"><label className="check"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />Remember me</label><Link to="/forgot-password" className="gold-link">Forgot password?</Link></div>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn btn-gold btn-block" disabled={busy}>{busy ? "Signing in…" : "Login"}</button>
        <p className="muted small center">Don&apos;t have an account? <Link to="/contact" className="gold-link">Contact us</Link></p>
      </form>
      {DEMO && <details className="demo-box"><summary>Demo access</summary><p>Not real security. Password: <code>{DEMO_PASSWORD}</code>. <Link to="/register" className="gold-link">Create a demo account</Link></p>
        <div className="demo-btns">{[["Client", "client@demo.justicelaw.test"], ["Lawyer", "lawyer@demo.justicelaw.test"], ["Admin", "admin@demo.justicelaw.test"]].map(([l, e]) => <button type="button" key={l} className="btn btn-outline btn-sm" onClick={() => go(e, DEMO_PASSWORD)}>{l}</button>)}</div></details>}</div>
    </Shell>
  );
}
export function Register() {
  const { register } = useAuth(); const nav = useNavigate(); const [v, setV] = useState({ name: "", email: "", password: "" }); const [err, setErr] = useState("");
  const submit = (e) => { e.preventDefault(); if (v.name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email) || v.password.length < 8) return setErr("Enter your name, a valid email and a password of at least 8 characters."); const r = register(v); r.ok ? nav("/client") : setErr(r.error); };
  return (<Shell text="Create a demo client account. Nothing is stored on a server."><form className="auth-card" onSubmit={submit} noValidate><h1>Create account</h1>
    {[["name", "Full Name", "text"], ["email", "Email Address", "email"], ["password", "Password (min 8 characters)", "password"]].map(([k, l, t]) => <div className="field" key={k}><label className="sr" htmlFor={`r-${k}`}>{l}</label><input id={`r-${k}`} type={t} placeholder={l} value={v[k]} autoComplete={k === "password" ? "new-password" : k} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></div>)}
    {err && <p className="err" role="alert">{err}</p>}<button className="btn btn-gold btn-block">Register</button><p className="muted small center">Demo only: your password is never stored. Already registered? <Link to="/login" className="gold-link">Login</Link></p></form></Shell>);
}
export function Forgot() {
  const [sent, setSent] = useState(false); const [email, setEmail] = useState("");
  return (<Shell text="Password recovery"><form className="auth-card" onSubmit={(e) => { e.preventDefault(); if (/^\S+@\S+\.\S+$/.test(email)) setSent(true); }} noValidate><h1>Reset password</h1>
    {sent ? <p role="status">Demo mode: no email is sent. In full-stack mode a time-limited reset link is emailed if the account exists.</p> : <><div className="field"><label className="sr" htmlFor="f-email">Email Address</label><input id="f-email" type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} /></div><button className="btn btn-gold btn-block">Send reset link</button></>}
    <p className="muted small center"><Link to="/login" className="gold-link">Back to login</Link></p></form></Shell>);
}
export function VerifyEmail() {
  return (<Shell text="Email verification"><div className="auth-card"><h1>Email verification</h1><p>Demo mode: demo accounts are pre-verified. In full-stack mode, new clients receive a verification link before they can sign in.</p><Link to="/login" className="btn btn-gold btn-block">Go to login</Link></div></Shell>);
}
