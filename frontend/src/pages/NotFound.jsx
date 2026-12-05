import { Link } from "react-router-dom";
export default function NotFound() {
  return <section className="section page"><div className="container narrow center"><p className="big404">404</p><h1 className="h1">Page not found</h1><p className="lead">The page you are looking for does not exist or has moved.</p><Link to="/" className="btn btn-gold">Back to home</Link></div></section>;
}
