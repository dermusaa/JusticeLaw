import { Link } from "react-router-dom";
import Icon from "../components/Icons.jsx";
import { HeroArt } from "../components/Art.jsx";
import { useSettings } from "../data/store.jsx";
import { PracticeGrid } from "./PracticeAreas.jsx";
import { LawyerGrid } from "./Lawyers.jsx";
import { CaseGrid } from "./CaseStudies.jsx";
import BookSection from "./Book.jsx";
import { SectionHead } from "../components/Layout.jsx";

export const stats = [["10+", "Years of Experience"], ["500+", "Cases Won"], ["98%", "Client Satisfaction"], ["24/7", "Legal Support"]];

export default function Home() {
  const s = useSettings();
  const [l1 = "", l2 = "", l3 = ""] = s.heroTitle.split("|");
  const [w1, ...w2] = l2.split(" ");
  return (
    <>
      <section className="hero">
        <div className="hero-art"><HeroArt /></div>
        <div className="container hero-inner">
          <div className="hero-copy">
            <h1><span>{l1}</span><span className="g"><em>{w1}</em> {w2.join(" ")}</span><span className="gold">{l3}</span></h1>
            <p>{s.heroText}</p>
            <div className="hero-btns"><Link to="/book" className="btn btn-gold">Get Consultation <Icon name="arrow" size={16} /></Link><Link to="/practice-areas" className="btn btn-outline">Our Services</Link></div>
            <dl className="stats">{stats.map(([n, l]) => <div key={l}><dt>{n}</dt><dd>{l}</dd></div>)}</dl>
            <p className="tiny muted">Statistics are fictional demonstration content.</p>
          </div>
        </div>
      </section>
      <section className="section"><div className="container"><SectionHead title="Our Practice Areas" sub="Comprehensive legal services to meet your needs" /><PracticeGrid /></div></section>
      <section className="section alt"><div className="container"><SectionHead title="Our Lawyers" sub="Meet our team of experienced legal professionals" /><LawyerGrid /></div></section>
      <section className="section"><div className="container"><SectionHead title="Case Studies" sub="A selection of our successful cases" /><CaseGrid /></div></section>
      <section className="section alt flush"><BookSection /></section>
    </>
  );
}
