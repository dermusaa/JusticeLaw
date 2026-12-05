import { Link, useParams } from "react-router-dom";
import PageHeader from "../components/PageHeader.jsx";
import NotFound from "./NotFound.jsx";
import useFetch from "../hooks/useFetch.js";
import { api } from "../services/api.js";

export default function LawyerProfile() {
  const { slug } = useParams();
  const { data, error, loading } = useFetch(() => api.lawyer(slug), [slug]);
  if (loading) return <p className="container section muted">Loading...</p>;
  if (error || !data) return <NotFound />;
  return (
    <>
      <PageHeader eyebrow={data.title} title={`${data.user.firstName} ${data.user.lastName}`} lead={`${data.yearsExperience} years of experience`} />
      <section className="section"><div className="container narrow">
        <p className="muted">{data.bio}</p>
        <h3>Practice Areas</h3>
        <ul className="checks">{data.practiceAreas.map((a) => <li key={a.slug}>{a.name}</li>)}</ul>
        <Link to="/book" className="btn btn--gold">Book Consultation</Link>
      </div></section>
    </>
  );
}
