import { Link } from "react-router-dom";
export default function NotFound() {
  return (
    <section className="section page-stub"><div className="container">
      <p className="eyebrow">Error 404</p><h1>Page not found</h1>
      <p className="lead">The page you are looking for does not exist.</p>
      <Link to="/" className="btn btn--gold">Back to Home</Link>
    </div></section>
  );
}
