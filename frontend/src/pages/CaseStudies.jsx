import { Link, useParams } from "react-router-dom";
import Icon from "../components/Icons.jsx";
import { GavelArt, HouseArt, HandshakeArt } from "../components/Art.jsx";
import { SectionHead } from "../components/Layout.jsx";
import { useStore } from "../data/store.jsx";
import { apiEnabled } from "../api/client.js";
import NotFound from "./NotFound.jsx";

export const CaseArt = ({ art }) => (art === "house" ? <HouseArt /> : art === "handshake" ? <HandshakeArt /> : <GavelArt />);

export function CaseGrid({ heading: Heading = "h3" }) {
  const { data } = useStore();
  return (
    <div className="grid-3">
      {data.caseStudies.length === 0 && <p className="muted">No published case studies.</p>}
      {data.caseStudies.map((c) => (
        <article key={c.id} className="card casecard">
          <div className="case-img"><CaseArt art={c.art} /><span className="cat">{c.category}</span></div>
          <Heading>{c.title}</Heading><p>{c.summary}</p>
          <Link to={`/cases/${c.id}`} className="readcase">Read Case <Icon name="arrow" size={14} /></Link>
        </article>
      ))}
    </div>
  );
}
export default function CaseStudies() {
  return <section className="section page"><div className="container"><SectionHead heading="h1" title="Case Studies" sub="A selection of our successful cases" /><CaseGrid heading="h2" />{!apiEnabled && <p className="muted tiny center">All case studies are fictional and for demonstration only.</p>}</div></section>;
}
export function CaseStudyDetail() {
  const { id } = useParams();
  const c = useStore().data.caseStudies.find((x) => x.id === id);
  if (!c) return <NotFound />;
  return (
    <section className="section page"><div className="container narrow">
      <Link to="/cases" className="back">← All case studies</Link>
      <div className="case-img wide"><CaseArt art={c.art} /><span className="cat">{c.category}</span></div>
      <h1 className="h1">{c.title}</h1>
      {(Array.isArray(c.body) ? c.body : String(c.body).split("\n\n")).map((p, i) => <p key={i} className="lead">{p}</p>)}
      <p className="outcome"><strong>Outcome:</strong> {c.outcome}</p>
      <Link to="/book" className="btn btn-gold">Discuss your matter</Link>
    </div></section>
  );
}
