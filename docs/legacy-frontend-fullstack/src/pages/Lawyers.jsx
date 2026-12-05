import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader.jsx";
import useFetch from "../hooks/useFetch.js";
import { api } from "../services/api.js";

export default function Lawyers() {
  const { data, error, loading } = useFetch(api.lawyers);
  return (
    <>
      <PageHeader title="Our Lawyers" lead="Experienced advocates across every practice area." />
      <section className="section"><div className="container">
        {loading && <p className="muted">Loading...</p>}
        {error && <p className="notice notice--error">Could not load lawyers. Is the API running?</p>}
        {data?.length === 0 && <p className="muted">No lawyer profiles yet. Run <code>npm run seed:demo</code> in the backend to add demo profiles.</p>}
        <div className="services-grid">
          {data?.map((l) => (
            <Link key={l.slug} to={`/lawyers/${l.slug}`} className="card service-card">
              <h3>{l.user.firstName} {l.user.lastName}</h3><p className="eyebrow">{l.title}</p>
              <p>{l.practiceAreas.map((a) => a.name).join(" · ")}</p>
            </Link>
          ))}
        </div>
      </div></section>
    </>
  );
}
