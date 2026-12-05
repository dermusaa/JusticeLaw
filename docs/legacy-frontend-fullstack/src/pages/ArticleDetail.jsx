import { useParams } from "react-router-dom";
import PageHeader from "../components/PageHeader.jsx";
import NotFound from "./NotFound.jsx";
import useFetch from "../hooks/useFetch.js";
import { api } from "../services/api.js";

export default function ArticleDetail() {
  const { slug } = useParams();
  const { data, error, loading } = useFetch(() => api.article(slug), [slug]);
  if (loading) return <p className="container section muted">Loading...</p>;
  if (error || !data) return <NotFound />;
  return (
    <>
      <PageHeader eyebrow={data.category} title={data.title} />
      {/* Body is rendered as text paragraphs; React escapes it, so stored HTML cannot execute. */}
      <section className="section"><div className="container narrow">{data.body.split("\n").map((p, i) => <p key={i} className="muted">{p}</p>)}</div></section>
    </>
  );
}
