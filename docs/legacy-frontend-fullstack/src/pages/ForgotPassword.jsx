import { useState } from "react";
import { Link } from "react-router-dom";
import Field from "../components/Field.jsx";
import { api } from "../services/api.js";
import "../styles/auth.css";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);
  async function submit(e) { e.preventDefault(); setErr(null); try { setMsg((await api.forgotPassword(email)).message); } catch (x) { setErr(x.message); } }
  return (
    <section className="auth"><form className="card auth__card" onSubmit={submit}>
      <h1>Forgot Password</h1>
      <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      {msg && <p className="notice notice--ok">{msg} (Demo: the link is printed in the backend console.)</p>}
      {err && <p className="notice notice--error">{err}</p>}
      <button className="btn btn--gold">Send Reset Link</button>
      <p className="auth__links"><Link to="/login">Back to Sign In</Link></p>
    </form></section>
  );
}
