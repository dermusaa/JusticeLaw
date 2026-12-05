import PageHeader from "../components/PageHeader.jsx";
import { caseStudies } from "../utils/content.js";

export default function CaseStudies() {
  return (
    <>
      <PageHeader title="Case Studies" lead="Representative outcomes. All stories are fictional demo content." />
      <section className="section"><div className="container services-grid">
        {caseStudies.map((c) => (
          <article className="card" key={c.title}>
            <p className="eyebrow">{c.area}</p><h3>{c.title}</h3><p className="muted">{c.text}</p><strong className="gold">{c.result}</strong>
          </article>
        ))}
      </div></section>
    </>
  );
}
