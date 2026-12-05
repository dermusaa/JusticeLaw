import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader.jsx";
import useGsapContext from "../hooks/useGsapContext.js";
import { revealOnScroll } from "../animations/gsapAnimations.js";
import { aboutStats, trustItems } from "../utils/content.js";

export default function About() {
  const ref = useGsapContext((root) => revealOnScroll(root));
  return (
    <div ref={ref}>
      <PageHeader title="About JusticeLaw" lead="A modern law firm built on discretion, preparation and results. (Demo firm for a portfolio project.)" />
      <section className="section"><div className="container two-col">
        <div data-reveal><h2 className="left">Counsel you can rely on</h2>
          <p className="muted">JusticeLaw brings together experienced lawyers across six practice areas. We listen first, explain options in plain language, and act decisively on your behalf.</p>
          <Link to="/book" className="btn btn--gold">Book Consultation</Link></div>
        <div className="stats" data-reveal>{aboutStats.map(([n, l]) => <div key={l}><strong>{n}</strong><span>{l}</span></div>)}</div>
      </div></section>
      <section className="section section--navy"><div className="container trust-grid">
        {trustItems.map(({ icon: Icon, title, text }) => <div className="trust" key={title} data-reveal><Icon size={30} strokeWidth={1.4} /><h4>{title}</h4><p>{text}</p></div>)}
      </div></section>
    </div>
  );
}
