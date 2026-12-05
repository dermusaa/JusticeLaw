import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../services/api.js";
import "../styles/auth.css";

export default function VerifyEmail() {
  const token = useSearchParams()[0].get("token") || "";
  const [status, setStatus] = useState("working");
  useEffect(() => { api.verifyEmail(token).then(() => setStatus("ok")).catch(() => setStatus("error")); }, [token]);
  return (
    <section className="auth"><div className="card auth__card">
      <h1>{status === "working" ? "Verifying..." : status === "ok" ? "Email verified" : "Link invalid or expired"}</h1>
      <Link to="/login" className="btn btn--gold">Sign In</Link>
    </div></section>
  );
}
