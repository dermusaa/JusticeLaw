import { Link } from "react-router-dom";
import useFetch from "../../hooks/useFetch.js";
import { api } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

// Client and lawyer overview: counts of their (server-scoped) cases.
export default function Overview({ casesPath }) {
  const { user } = useAuth();
  const { data } = useFetch(api.cases);
  const active = data?.filter((c) => c.status !== "CLOSED").length ?? "-";
  return (
    <div className="stack">
      <h2 className="left">Welcome, {user.firstName}</h2>
      {!user.emailVerifiedAt && <p className="notice notice--error">Your email is not verified yet.</p>}
      <div className="stats"><div><strong>{data?.length ?? "-"}</strong><span>Total cases</span></div><div><strong>{active}</strong><span>Open cases</span></div></div>
      <Link to={casesPath} className="btn btn--gold">View Cases</Link>
    </div>
  );
}
