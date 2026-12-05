import { Link } from "react-router-dom";
import { Scale } from "lucide-react";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div><Link to="/" className="logo"><Scale size={22} /> <span>Justice<b>Law</b></span></Link>
          <p className="muted">Demo portfolio project. Not a real law firm.</p></div>
        <div className="footer__links">
          <Link to="/about">About</Link><Link to="/services">Services</Link><Link to="/contact">Contact</Link>
          <Link to="/privacy">Privacy Policy</Link><Link to="/terms">Terms of Service</Link>
        </div>
      </div>
      <p className="footer__copy">&copy; {new Date().getFullYear()} JusticeLaw. All rights reserved.</p>
    </footer>
  );
}
