import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader.jsx";
import { practiceAreaLinks } from "../utils/content.js";

export default function Services() {
  return (
    <>
      <PageHeader title="Legal Services" lead="Six practice areas, one standard of excellence." />
      <section className="section"><div className="container stack">
        {practiceAreaLinks.map(({ slug, name, summary, icon: Icon }) => (
          <article className="card row-card" id={slug} key={slug}>
            <Icon size={40} strokeWidth={1.3} />
            <div><h3>{name}</h3><p className="muted">{summary}</p></div>
            <Link to={`/services/${slug}`} className="btn btn--ghost">Learn More</Link>
          </article>
        ))}
      </div></section>
    </>
  );
}
