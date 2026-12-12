import { Link, useSearchParams } from "react-router-dom";
import { useStore } from "../data/store.jsx";

export default function Search() {
  const { data } = useStore();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const terms = query.trim().toLowerCase().split(/\s+/);
  const results = [
    ...data.practiceAreas.map(p => ["Practice area", "/practice-areas/" + p.id, p.name, p.short]),
    ...data.lawyers.map(p => ["Lawyer", "/lawyers/" + p.id, p.name, p.spec]),
    ...data.caseStudies.map(p => ["Case study", "/cases/" + p.id, p.title, p.summary]),
    ...data.posts.filter(p => p.published).map(p => ["Article", "/blog/" + p.id, p.title, p.excerpt]),
    ...data.pages.map(p => ["Page", "/" + p.id, p.title, p.body]),
    ["Page", "/contact", "Contact us"],
    ["Page", "/book", "Book a consultation"],
  ].filter(([type, , title, text]) => {
    const content = [type, title, text].join(" ").toLowerCase();
    return terms.every(term => content.includes(term));
  });
  return <section className="section page"><div className="container narrow">
    <h1 className="h1">Search JusticeLaw</h1>
    <div className="field"><label htmlFor="search">Search public pages</label>
      <input type="search" id="search" value={query} maxLength={120}
        onChange={e => setParams({ q: e.target.value }, { replace: true })} />
    </div>
    <p role="status">{results.length} results</p>
    {results.map(([type, url, title]) => <p className="top-gap" key={url}>
      <Link className="link" to={url}>{title}</Link> &middot; {type}
    </p>)}
  </div></section>;
}
