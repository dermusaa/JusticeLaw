// Minimal gold outline icon set (24px grid). No external icon library required.
const P = {
  gavel: "M14 13l-8.5 8.5a2.1 2.1 0 01-3-3L11 10M16 16l6-6M8 8l6-6 6 6-6 6zM3 21h8",
  family: "M9 11a3 3 0 100-6 3 3 0 000 6zM17 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 14.2c2.7.2 5 2.2 5 5.8",
  briefcase: "M3 8h18v12H3zM8 8V5h8v3M3 13h18M11 13v2h2v-2",
  building: "M5 21V3h14v18M3 21h18M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M11 21v-3h2v3",
  scales: "M12 3v18M7 21h10M4 7h16M4 7l-3 7a3.5 3.5 0 006 0zM20 7l-3 7a3.5 3.5 0 006 0z",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-7 8-7s8 3 8 7",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M8 14h2M12 14h2M16 14h2",
  folder: "M3 6h6l2 2h10v11H3z",
  users: "M9 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-3 2.7-5.5 6-5.5S15 17 15 20M16 5.5a3 3 0 010 5.5M18 14.8c1.8.7 3 2.4 3 5.2",
  doc: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7M9 9h3",
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1-2 3.4-.2-.1a1.7 1.7 0 00-1.9.1 7 7 0 01-1.2.7 1.7 1.7 0 00-1 1.5V23h-4v-.5a1.7 1.7 0 00-1-1.5 7 7 0 01-1.2-.7 1.7 1.7 0 00-1.9-.1l-.2.1-2-3.4.1-.1A1.7 1.7 0 004.6 15a7 7 0 010-1.4 1.7 1.7 0 00-.3-1.8L4.2 11.7l2-3.4.2.1a1.7 1.7 0 001.9-.1 7 7 0 011.2-.7 1.7 1.7 0 001-1.5V5h4v.5a1.7 1.7 0 001 1.5c.4.2.8.4 1.2.7a1.7 1.7 0 001.9.1l.2-.1 2 3.4-.1.1a1.7 1.7 0 00-.3 1.8 7 7 0 010 1.4z",
  logout: "M9 4H4v16h5M16 8l4 4-4 4M20 12H9",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-5-5",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z",
  eyeoff: "M3 3l18 18M10.6 6.1A9.6 9.6 0 0112 6c6 0 10 6 10 6a17 17 0 01-3.2 3.8M6.5 7.5A17 17 0 002 12s4 7 10 7c1.6 0 3-.4 4.3-1M9.9 9.9a3 3 0 004.2 4.2",
  check: "M4 12l5 5L20 6",
  arrow: "M5 12h14M13 6l6 6-6 6",
  linkedin: "M5 9v11M5 4.5v.5M10 20v-7a3 3 0 016 0v7M10 9v11",
  mail: "M3 5h18v14H3zM3 6l9 7 9-7",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6L6 18",
  pencil: "M4 20l1-5L16 4l4 4L9 19zM14 6l4 4",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6",
  plus: "M12 5v14M5 12h14",
  chevron: "M6 9l6 6 6-6",
  bell: "M6 17V11a6 6 0 1112 0v6l2 2H4zM10 21h4",
  message: "M4 5h16v11H9l-5 4z",
  lock: "M6 11h12v9H6zM8 11V8a4 4 0 018 0v3",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A15 15 0 013 6a2 2 0 012-2z",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",
  book: "M5 4h10a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h10",
};
export default function Icon({ name, size = 20, className = "", ...rest }) {
  return (
    <svg className={`icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
      <path d={P[name] || P.doc} />
    </svg>
  );
}

export function Logo({ size = 30, sub }) {
  return (
    <span className="logo">
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="var(--gold)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M24 7v32M14 41h20M8 14h32M24 7a1.5 1.5 0 100-.1" />
        <path d="M8 14l-6 13a6.5 6.5 0 0012 0zM40 14l-6 13a6.5 6.5 0 0012 0zM2 27h12M34 27h12" />
      </svg>
      <span className="logo-text"><span className="logo-name">JusticeLaw</span>{sub && <small>{sub}</small>}</span>
    </span>
  );
}
