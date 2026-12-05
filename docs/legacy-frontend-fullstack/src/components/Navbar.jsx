import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Scale, Menu, X, ChevronDown } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { practiceAreaLinks } from "../utils/content.js";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const close = () => setOpen(false);
  return (
    <header className="nav">
      <div className="container nav__inner">
        <Link to="/" className="logo" onClick={close}><Scale size={26} /> <span>Justice<b>Law</b></span></Link>
        <button className="nav__toggle" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
        <nav className={`nav__links ${open ? "is-open" : ""}`}>
          <NavLink to="/" end onClick={close}>Home</NavLink>
          <NavLink to="/about" onClick={close}>About</NavLink>
          <div className="dropdown">
            <NavLink to="/services" onClick={close}>Services <ChevronDown size={14} /></NavLink>
            <div className="dropdown__menu">
              {practiceAreaLinks.map((a) => <Link key={a.slug} to={`/services#${a.slug}`} onClick={close}>{a.name}</Link>)}
            </div>
          </div>
          <NavLink to="/cases" onClick={close}>Cases</NavLink>
          <NavLink to="/blog" onClick={close}>Blog</NavLink>
          <NavLink to="/contact" onClick={close}>Contact</NavLink>
          <NavLink to={user ? "/portal" : "/login"} onClick={close}>{user ? "My Portal" : "Client Portal"}</NavLink>
          <Link to="/book" className="btn btn--gold" onClick={close}>Book Consultation</Link>
        </nav>
      </div>
    </header>
  );
}
