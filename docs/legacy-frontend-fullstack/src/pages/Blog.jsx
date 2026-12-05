import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader.jsx";
import useFetch from "../hooks/useFetch.js";
import { api } from "../services/api.js";

export default function Blog() {
  const { data, error, loading } = useFetch(api.articles);
  return (
    <>
      <PageHeader title="Legal Insights" lead="Practical guidance from our lawyers." />
      <section className="section"><div className="container services-grid">
        {loading && <p className="muted">Loading...</p>}
        {error && <p className="notice notice--error">Could not load articles.</p>}
        {data?.map((a) => (
          <Link key={a.id} to={`/blog/${a.slug}`} className="card service-card">
            <p className="eyebrow">{a.category}</p><h3>{a.title}</h3><p>{a.excerpt}</p>
          </Link>
        ))}
      </div></section>
    </>
  );
}
