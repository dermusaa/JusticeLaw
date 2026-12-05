// VERIFICATION-ONLY stand-in for react-router-dom (v6 subset) using hash URLs.
// The shipped app uses the real react-router-dom; this exists only because package installs were
// unavailable in the build sandbox. See TEST_REPORT.md.
import React, { createContext, useContext, useEffect, useState, Children, isValidElement } from "react";

const Loc = createContext("/");
const OutletCtx = createContext(null);
const ParamCtx = createContext({});
const getPath = () => (window.location.hash.replace(/^#/, "") || "/").split("?")[0];
const nav = (to) => { window.location.hash = to; };

export function HashRouter({ children }) {
  const [p, setP] = useState(getPath);
  useEffect(() => { const h = () => setP(getPath()); window.addEventListener("hashchange", h); return () => window.removeEventListener("hashchange", h); }, []);
  return <Loc.Provider value={p}>{children}</Loc.Provider>;
}
export const Route = () => null;
function toRoutes(children) {
  return Children.toArray(children).filter(isValidElement).map((c) => ({ path: c.props.path, index: c.props.index, element: c.props.element, children: toRoutes(c.props.children) }));
}
const segs = (s) => s.split("/").filter(Boolean);
// Returns all matching chains with a specificity score (static=3, param=2, splat=0, index=1), like react-router ranking.
function matchAll(routes, rest, params = {}) {
  const out = [];
  for (const r of routes) {
    if (r.index) { if (!rest.length) out.push({ chain: [{ r, params }], score: 1 }); continue; }
    if (r.path === undefined) { for (const m of matchAll(r.children, rest, params)) out.push({ chain: [{ r, params }, ...m.chain], score: m.score }); continue; }
    const ps = segs(r.path); const p = { ...params }; let ok = true; let i = 0; let score = 0;
    for (; i < ps.length; i++) { if (ps[i] === "*") { i = rest.length; break; } if (rest[i] === undefined) { ok = false; break; } if (ps[i].startsWith(":")) { p[ps[i].slice(1)] = decodeURIComponent(rest[i]); score += 2; } else if (ps[i] === rest[i]) score += 3; else { ok = false; break; } }
    if (!ok) continue;
    const remaining = rest.slice(i);
    if (r.children.length) { for (const m of matchAll(r.children, remaining, p)) out.push({ chain: [{ r, params: p }, ...m.chain], score: score + m.score }); }
    else if (!remaining.length || ps.includes("*")) out.push({ chain: [{ r, params: p }], score });
  }
  return out;
}
const match = (routes, rest) => { const all = matchAll(routes, rest); if (!all.length) return null; return all.reduce((a, b) => (b.score > a.score ? b : a)).chain; };
function Render({ chain, i }) {
  if (i >= chain.length) return null;
  const { r, params } = chain[i];
  return <ParamCtx.Provider value={params}><OutletCtx.Provider value={<Render chain={chain} i={i + 1} />}>{r.element ?? <Outlet />}</OutletCtx.Provider></ParamCtx.Provider>;
}
export function Routes({ children }) {
  const p = useContext(Loc); const chain = match(toRoutes(children), segs(p));
  return chain ? <Render chain={chain} i={0} /> : null;
}
export const Outlet = () => useContext(OutletCtx);
export const useParams = () => useContext(ParamCtx);
export const useLocation = () => ({ pathname: useContext(Loc) });
export const useNavigate = () => (to) => nav(to);
export function Navigate({ to }) { useEffect(() => { window.location.replace("#" + to); }, [to]); return null; }
export function Link({ to, children, ...rest }) { return <a href={"#" + to} {...rest}>{children}</a>; }
export function NavLink({ to, end, className, children, ...rest }) {
  const p = useContext(Loc); const active = end ? p === to : p === to || p.startsWith(to + "/");
  return <a href={"#" + to} className={typeof className === "function" ? className({ isActive: active }) : className} aria-current={active ? "page" : undefined} {...rest}>{children}</a>;
}
