import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import Icon, { Logo } from "./Icons.jsx";
import { useSettings } from "../data/store.jsx";

const links = [["/", "Home"], ["/about", "About"], ["/practice-areas", "Practice Areas"], ["/lawyers", "Lawyers"], ["/cases", "Cases"], ["/blog", "Blog"], ["/contact", "Contact"]];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); }, [pathname]);
  return (
    <header className="nav">
      <div className="nav-inner">
        <Link to="/" aria-label="JusticeLaw home"><Logo /></Link>
        <nav className={`nav-links ${open ? "open" : ""}`} aria-label="Main">
          {links.map(([to, label]) => <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => (isActive ? "active" : "")}>{label}</NavLink>)}
          <Link to="/login" className="btn btn-outline btn-sm nav-mobile-btn">Client Portal</Link>
          <Link to="/book" className="btn btn-gold btn-sm nav-mobile-btn">Get Consultation</Link>
        </nav>
        <div className="nav-cta">
          <Link to="/login" className="btn btn-outline btn-sm">Client Portal</Link>
          <Link to="/book" className="btn btn-gold btn-sm">Get Consultation</Link>
        </div>
        <button className="nav-toggle" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}><Icon name={open ? "close" : "menu"} size={24} /></button>
      </div>
    </header>
  );
}

export function Footer() {
  const s = useSettings();
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div><Logo /><p className="muted small">Fictional demonstration law firm. Not legal advice.</p></div>
        <div><h4>Explore</h4>{links.slice(1).map(([to, l]) => <Link key={to} to={to}>{l}</Link>)}</div>
        <div><h4>Legal</h4><Link to="/privacy">Privacy Policy</Link><Link to="/terms">Terms and Conditions</Link><Link to="/disclaimer">Legal Disclaimer</Link></div>
        <div><h4>Contact</h4><span className="muted small">{s.email}</span><span className="muted small">{s.phone}</span><span className="muted small">{s.address}</span></div>
      </div>
      <p className="container footer-note">Demo mode: all people, cases and statistics are fictional. Do not enter real or confidential information.</p>
    </footer>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (<><a href="#main" className="skip">Skip to content</a><Navbar /><main id="main"><Outlet /></main><Footer /></>);
}

export function SectionHead({ title, sub }) {
  return <div className="section-head"><h2>{title}</h2>{sub && <p>{sub}</p>}</div>;
}
export function StatusBadge({ status }) {
  const c = { "In Progress": "blue", Closed: "green", Pending: "gold", New: "gold", Contacted: "blue", Scheduled: "blue", Done: "green" }[status] || "gold";
  return <span className={`badge badge-${c}`}>{status}</span>;
}
