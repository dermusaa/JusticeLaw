import { Link, useParams } from "react-router-dom";
import Icon from "../components/Icons.jsx";
import { Portrait } from "../components/Art.jsx";
import { SectionHead } from "../components/Layout.jsx";
import { useSettings, useStore } from "../data/store.jsx";
import { apiEnabled } from "../api/client.js";
import NotFound from "./NotFound.jsx";

export function LawyerGrid({ heading: Heading = "h3" }) {
  const { data, loading } = useStore();
  const settings = useSettings();
  if (apiEnabled && !data.lawyers.length) return <p className="muted" role="status">{loading ? "Loading lawyer profiles…" : "No lawyer profiles are currently published."}</p>;
  return (
    <div className="grid-3">
      {data.lawyers.map((l) => (
        <article key={l.id} className="card lawyer">
          <Link to={`/lawyers/${l.id}`} className="portrait" aria-label={`${l.name} profile`}><Portrait variant={l.portrait || "a"} label={`Portrait of ${l.name} (illustrative portrait)`} /></Link>
          <Heading><Link to={`/lawyers/${l.id}`}>{l.name}</Link></Heading>
          <p className="role">{l.role}</p><p className="spec">{l.spec}</p>
          <div className="social">
            {!apiEnabled && <a href="https://www.linkedin.com/" aria-label={`${l.name} on LinkedIn (demo link)`} rel="noreferrer noopener"><Icon name="linkedin" size={17} /></a>}
            {apiEnabled && !settings.email ? <Link to="/contact" aria-label="Contact the firm"><Icon name="mail" size={16} /></Link> : <a href={`mailto:${apiEnabled ? settings.email : l.email}`} aria-label={apiEnabled ? "Email the firm" : `Email ${l.name}`}><Icon name="mail" size={17} /></a>}
          </div>
        </article>
      ))}
    </div>
  );
}
export default function Lawyers() {
  return <section className="section page"><div className="container"><SectionHead heading="h1" title="Our Lawyers" sub="Meet our team of experienced legal professionals" /><LawyerGrid heading="h2" /><p className="muted tiny center">{apiEnabled ? "Portraits are illustrative." : "All lawyer identities and portraits are fictional demonstration content."}</p></div></section>;
}
export function LawyerProfile() {
  const { id } = useParams();
  const { data, loading } = useStore();
  const settings = useSettings();
  const l = data.lawyers.find((x) => x.id === id);
  if (!l && loading) return <p className="loading" role="status">Loading lawyer profile…</p>;
  if (!l) return <NotFound />;
  return (
    <section className="section page"><div className="container profile">
      <div className="card lawyer solo"><div className="portrait"><Portrait variant={l.portrait || "a"} label={`Portrait of ${l.name} (illustrative portrait)`} /></div></div>
      <div>
        <Link to="/lawyers" className="back">← All lawyers</Link>
        <h1 className="h1">{l.name}</h1><p className="role">{l.role} · {l.spec}</p>
        <p className="lead">{l.bio}</p>
        <ul className="contact-list"><li><Icon name="clock" size={16} />{l.years} years of experience{!apiEnabled && " (fictional)"}</li><li><Icon name="mail" size={16} />{apiEnabled && !settings.email ? <Link to="/contact">Contact the firm</Link> : <a href={`mailto:${apiEnabled ? settings.email : l.email}`}>{apiEnabled ? settings.email : l.email}</a>}</li><li><Icon name="phone" size={16} />{apiEnabled ? settings.phone : l.phone}</li></ul>
        <Link to="/book" className="btn btn-gold">Book a Consultation</Link>
      </div>
    </div></section>
  );
}
