import { Link } from "react-router-dom";
import useFetch from "../hooks/useFetch.js";
import { api } from "../services/api.js";
import Hero from "../components/Hero.jsx";
import ServiceCard from "../components/ServiceCard.jsx";
import useGsapContext from "../hooks/useGsapContext.js";
import { revealOnScroll, staggerCards } from "../animations/gsapAnimations.js";
import { practiceAreaLinks, trustItems, processSteps } from "../utils/content.js";

export default function Home() {
  const testimonials = useFetch(api.testimonials);
  const articles = useFetch(api.articles);
  const ref = useGsapContext((root) => {
    revealOnScroll(root);
    staggerCards(root.querySelector(".services-grid"));
    staggerCards(root.querySelector(".trust-grid"), "[data-card]");
  });
  return (
    <div ref={ref}>
      <Hero />
      <section className="section">
        <div className="container trust-grid">
          {trustItems.map(({ icon: Icon, title, text }) => (
            <div className="trust" key={title} data-card><Icon size={30} strokeWidth={1.4} /><h4>{title}</h4><p>{text}</p></div>
          ))}
        </div>
      </section>
      <section className="section section--navy" id="practice">
        <div className="container">
          <h2 data-reveal>Our Practice Areas</h2>
          <div className="services-grid">{practiceAreaLinks.map((a) => <ServiceCard key={a.slug} area={a} />)}</div>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <h2 data-reveal>Our Legal Process</h2>
          <ol className="process">
            {processSteps.map(([t, d], i) => (
              <li key={t} data-reveal><span>{String(i + 1).padStart(2, "0")}</span><h4>{t}</h4><p>{d}</p></li>
            ))}
          </ol>
        </div>
      </section>
      {testimonials.data?.length > 0 && <section className="section section--navy"><div className="container">
        <h2 data-reveal>Client Testimonials</h2>
        <div className="services-grid">{testimonials.data.slice(0, 3).map((t) => (
          <figure className="card" key={t.id} data-reveal><blockquote className="quote">&ldquo;{t.quote}&rdquo;</blockquote>
            <figcaption className="muted">{t.authorName}{t.authorRole ? `, ${t.authorRole}` : ""}</figcaption></figure>))}</div></div></section>}
      {articles.data?.length > 0 && <section className="section"><div className="container">
        <h2 data-reveal>Latest Articles</h2>
        <div className="services-grid">{articles.data.slice(0, 3).map((a) => (
          <Link key={a.id} to={`/blog/${a.slug}`} className="card service-card" data-reveal><p className="eyebrow">{a.category}</p><h3>{a.title}</h3><p>{a.excerpt}</p></Link>))}</div></div></section>}
      <section className="section cta"><div className="container"><h2 data-reveal>Ready to talk?</h2>
        <p className="lead" style={{ margin: "0 auto 1.5rem" }}>Book a confidential consultation with our team.</p>
        <Link to="/book" className="btn btn--gold">Book Consultation</Link></div></section>
    </div>
  );
}
