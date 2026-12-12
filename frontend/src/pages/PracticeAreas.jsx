import { Link, useParams } from "react-router-dom";
import Icon from "../components/Icons.jsx";
import { SectionHead } from "../components/Layout.jsx";
import { useStore } from "../data/store.jsx";
import NotFound from "./NotFound.jsx";

export function PracticeGrid({ heading: Heading = "h3" }) {
  const { data } = useStore();
  return (
    <div className="grid-3">
      {data.practiceAreas.map((p) => (
        <Link key={p.id} to={`/practice-areas/${p.id}`} className="card practice">
          <Icon name={p.icon} size={30} className="gold-icon" />
          <Heading>{p.name}</Heading><p>{p.short}</p>
        </Link>
      ))}
    </div>
  );
}
export default function PracticeAreas() {
  return <section className="section page"><div className="container"><SectionHead heading="h1" title="Our Practice Areas" sub="Comprehensive legal services to meet your needs" /><PracticeGrid heading="h2" /></div></section>;
}
export function PracticeDetail() {
  const { id } = useParams();
  const { data, loading } = useStore();
  const p = data.practiceAreas.find((x) => x.id === id);
  if (!p && loading) return <p className="loading" role="status">Loading practice area…</p>;
  if (!p) return <NotFound />;
  return (
    <section className="section page"><div className="container narrow">
      <Link to="/practice-areas" className="back">← All practice areas</Link>
      <Icon name={p.icon} size={36} className="gold-icon" /><h1 className="h1">{p.name}</h1>
      <p className="lead">{p.long}</p>
      {p.points.length > 0 && <><h3>What we cover</h3><ul className="ticks">{p.points.map((x) => <li key={x}><Icon name="check" size={16} />{x}</li>)}</ul></>}
      <Link to="/book" className="btn btn-gold">Book a Consultation</Link>
    </div></section>
  );
}
