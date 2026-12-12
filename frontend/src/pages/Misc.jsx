import { Link, useParams } from "react-router-dom";
import Icon from "../components/Icons.jsx";
import { SectionHead } from "../components/Layout.jsx";
import ConsultForm from "../components/ConsultForm.jsx";
import { useSettings, useStore } from "../data/store.jsx";
import { apiEnabled } from "../api/client.js";
import NotFound from "./NotFound.jsx";

export function Contact() {
  const s = useSettings();
  return (
    <section className="section page"><div className="container">
      <SectionHead heading="h1" title="Contact Us" sub="Send a message and we will respond shortly" />
      <div className="two-col">
        <div className="card info"><h2>Our office</h2><ul className="contact-list"><li><Icon name="mail" size={16} />{s.email}</li><li><Icon name="phone" size={16} />{s.phone}</li><li><Icon name="building" size={16} />{s.address}</li></ul><p className="muted small">{apiEnabled ? "Use the form to contact our team." : "Placeholder contact details for a fictional firm."}</p></div>
        <ConsultForm enquiry title="Contact form" />
      </div>
    </div></section>
  );
}
export function About() {
  const p = useStore().data.pages.find((x) => x.id === "about");
  return <section className="section page"><div className="container narrow"><h1 className="h1">{p?.title}</h1><p className="lead">{p?.body}</p><Link to="/lawyers" className="btn btn-outline">Meet the team</Link></div></section>;
}
export function Legal({ id }) {
  const p = useStore().data.pages.find((x) => x.id === id);
  if (!p) return <NotFound />;
  return <section className="section page"><div className="container narrow"><h1 className="h1">{p.title}</h1><p className="lead">{p.body}</p>{!apiEnabled && <p className="muted small">Demonstration text, not reviewed by a lawyer.</p>}</div></section>;
}
export function Blog() {
  const { posts } = useStore().data;
  return (
    <section className="section page"><div className="container"><SectionHead heading="h1" title="Legal Insights" sub={apiEnabled ? "Articles from our team" : "Sample articles (fictional demonstration content)"} />
      <div className="grid-3">{posts.filter((p) => p.published).map((a) => <Link key={a.id} to={`/blog/${a.id}`} className="card post"><span className="cat static">{a.category}</span><h2>{a.title}</h2><p>{a.excerpt}</p><span className="muted tiny">{a.date}</span></Link>)}</div>
    </div></section>
  );
}
export function Article() {
  const { id } = useParams();
  const { data, loading } = useStore();
  const a = data.posts.find((x) => x.id === id);
  if (!a && loading) return <p className="loading" role="status">Loading article…</p>;
  if (!a) return <NotFound />;
  return <section className="section page"><div className="container narrow"><Link to="/blog" className="back">← All articles</Link><span className="cat static">{a.category}</span><h1 className="h1">{a.title}</h1><p className="muted small">{a.date}</p>{String(a.body).split("\n\n").map((t, i) => <p key={i} className="lead">{t}</p>)}</div></section>;
}
