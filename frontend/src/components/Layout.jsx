import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";

import Icon, { Logo } from "./Icons.jsx";
import { useSettings } from "../data/store.jsx";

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
            Fictional demonstration law firm. Not legal advice.
          </p>
        </div>

        <div>
          <h4>Explore</h4>

          {links.slice(1).map(([to, label]) => (
            <Link key={to} to={to}>
              {label}
            </Link>
          ))}
        </div>

        <div>
          <h4>Legal</h4>

          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms and Conditions</Link>
          <Link to="/disclaimer">Legal Disclaimer</Link>
        </div>

        <div>
          <h4>Contact</h4>

          <span className="muted small">{s.email}</span>
          <span className="muted small">{s.phone}</span>
          <span className="muted small">{s.address}</span>
        </div>
      </div>

      <p className="container footer-note">
        Demo mode: all people, cases, statistics and portraits are fictional
        demonstration content. Do not enter real or confidential information.
      </p>
    </footer>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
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
        <Outlet />
      </main>

      <Footer />
    </>
  );
}

export function SectionHead({ title, sub }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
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
