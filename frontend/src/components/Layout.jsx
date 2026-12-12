import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";

import { apiEnabled } from "../api/client.js";
import Icon, { Logo } from "./Icons.jsx";
import { useSettings, useStore } from "../data/store.jsx";

const links = [
  ["/", "Home"],
  ["/about", "About"],
  ["/practice-areas", "Practice Areas"],
  ["/lawyers", "Lawyers"],
  ["/cases", "Cases"],
  ["/blog", "Blog"],
  ["/contact", "Contact"],
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const headerRef = useRef(null);
  const toggleRef = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    }

    function handleOutsideClick(event) {
      if (!headerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handleOutsideClick);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handleOutsideClick);
    };
  }, [open]);

  return (
    <header className="nav" ref={headerRef}>
      <div className="nav-inner">
        <Link
          to="/"
          aria-label="JusticeLaw home"
          onClick={() => setOpen(false)}
        >
          <Logo />
        </Link>

        <nav
          id="main-navigation"
          className={`nav-links ${open ? "open" : ""}`}
          aria-label="Main navigation"
        >
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setOpen(false)}
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              {label}
            </NavLink>
          ))}

          <Link
            to="/login"
            className="btn btn-outline btn-sm nav-mobile-btn"
            onClick={() => setOpen(false)}
          >
            Client Portal
          </Link>

          <Link
            to="/book"
            className="btn btn-gold btn-sm nav-mobile-btn"
            onClick={() => setOpen(false)}
          >
            Get Consultation
          </Link>
        </nav>

        <div className="nav-cta">
          <Link to="/login" className="btn btn-outline btn-sm">
            Client Portal
          </Link>

          <Link to="/book" className="btn btn-gold btn-sm">
            Get Consultation
          </Link>
        </div>

        <button
          ref={toggleRef}
          type="button"
          className="nav-toggle"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="main-navigation"
          onClick={() => setOpen((value) => !value)}
        >
          <Icon name={open ? "close" : "menu"} size={24} />
        </button>
      </div>
    </header>
  );
}

export function Footer() {
  const s = useSettings();

  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Link to="/" aria-label="JusticeLaw home">
            <Logo />
          </Link>

          <p className="muted small">
            {apiEnabled ? s.name : "Fictional demonstration law firm. Not legal advice."}
          </p>
        </div>

        <div>
          <h2>Explore</h2>
          <Link to="/search">Search</Link>

          {links.slice(1).map(([to, label]) => (
            <Link key={to} to={to}>
              {label}
            </Link>
          ))}
        </div>

        <div>
          <h2>Legal</h2>

          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms and Conditions</Link>
          <Link to="/disclaimer">Legal Disclaimer</Link>
        </div>

        <div>
          <h2>Contact</h2>

          {s.email ? <a href={`mailto:${s.email}`}>{s.email}</a> : <Link to="/contact">Contact us</Link>}
          <span className="muted small">{s.phone}</span>
          <span className="muted small">{s.address}</span>
        </div>
      </div>

      <p className="container footer-note">
        {apiEnabled ? "For evaluation only. Do not submit confidential information." : "Demo mode. All people, cases, statistics and portraits are fictional. Do not enter real or confidential information."}
      </p>
    </footer>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  const { loading, failed, refresh } = useStore();
  const mainRef = useRef(null);

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, [pathname]);

  function skipToContent(event) {
    event.preventDefault();
    mainRef.current?.focus();
    mainRef.current?.scrollIntoView({
      block: "start",
      behavior: "instant",
    });
  }

  return (
    <>
      <a href="#main" className="skip" onClick={skipToContent}>
        Skip to content
      </a>

      <Navbar />

      <main id="main" ref={mainRef} tabIndex={-1}>
        {failed && <p className="panel" role="alert">Some content could not load. <button className="link" onClick={refresh}>Retry</button></p>}
        {loading ? <p className="loading" role="status">Loading...</p> : <Outlet />}
      </main>

      <Footer />
    </>
  );
}

export function SectionHead({ title, sub, heading: Heading = "h2" }) {
  return (
    <div className="section-head">
      <Heading>{title}</Heading>
      {sub && <p>{sub}</p>}
    </div>
  );
}

export function StatusBadge({ status }) {
  const colors = {
    "In Progress": "blue",
    Closed: "green",
    Pending: "gold",
    New: "gold",
    Contacted: "blue",
    Scheduled: "blue",
    Done: "green",
    Resolved: "green",
  };

  const color = colors[status] || "gold";

  return <span className={`badge badge-${color}`}>{status}</span>;
}
