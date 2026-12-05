import { Link, useParams } from "react-router-dom";
import PageHeader from "../components/PageHeader.jsx";
import NotFound from "./NotFound.jsx";
import { practiceAreaLinks } from "../utils/content.js";

export default function PracticeAreaDetail() {
  const area = practiceAreaLinks.find((a) => a.slug === useParams().slug);
  if (!area) return <NotFound />;
  return (
    <>
      <PageHeader eyebrow="Practice Area" title={area.name} lead={area.summary} />
      <section className="section"><div className="container narrow">
        <p className="muted">Our {area.name.toLowerCase()} team advises individuals and organizations from the first consultation through resolution. (Demo text: replace with your firm's real description.)</p>
        <ul className="checks"><li>Confidential case evaluation</li><li>Clear strategy and timelines</li><li>Regular progress updates in your client portal</li></ul>
        <Link to="/book" className="btn btn--gold">Book Consultation</Link>
      </div></section>
    </>
  );
}
