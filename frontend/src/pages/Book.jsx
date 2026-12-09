import Icon from "../components/Icons.jsx";
import { ConsultArt } from "../components/Art.jsx";
import ConsultForm from "../components/ConsultForm.jsx";

export default function BookSection({ heading: Heading = "h2" }) {
  return (
    <div className="book">
      <div className="book-art"><ConsultArt /></div>
      <div className="book-left">
        <Heading className="book-title">Book a<br />Consultation</Heading>
        <p>Get expert legal advice from our experienced attorneys. Fill out the form and we'll contact you shortly.</p>
        <ul className="ticks">{["Confidential Consultation", "Expert Legal Advice", "Flexible Scheduling"].map((t) => <li key={t}><Icon name="check" size={16} />{t}</li>)}</ul>
      </div>
      <div className="book-right"><ConsultForm /></div>
    </div>
  );
}
export function BookPage() { return <section className="page book-page"><BookSection heading="h1" /></section>; }
