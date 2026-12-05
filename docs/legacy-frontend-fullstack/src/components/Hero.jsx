import { Link } from "react-router-dom";
import useGsapContext from "../hooks/useGsapContext.js";
import { heroReveal } from "../animations/gsapAnimations.js";

export default function Hero() {
  const ref = useGsapContext((root) => heroReveal(root));
  return (
    <section className="hero" ref={ref}>
      <div className="container hero__content">
        <p className="eyebrow" data-hero-fade>Trusted Legal Counsel</p>
        <h1><span className="clip"><span data-hero-line>Justice Delivered</span></span>
            <span className="clip"><span data-hero-line>With <em>Integrity</em></span></span></h1>
        <p className="lead" data-hero-fade>Experienced lawyers. Confidential advice. Results that protect what matters most.</p>
        <div className="hero__cta" data-hero-fade>
          <Link to="/book" className="btn btn--gold">Book Consultation</Link>
          <Link to="/services" className="btn btn--ghost">Our Services</Link>
        </div>
      </div>
    </section>
  );
}
