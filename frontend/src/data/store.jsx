// Browser-only demo store. NOT a database and NOT secure: it lives in localStorage.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as seed from "./seed.js";

const VERSION = "jl-demo-v1";
const COLLECTIONS = ["clients", "lawyers", "cases", "consultations", "practiceAreas", "posts", "caseStudies", "pages", "documents", "messages", "settings", "users", "audit"];
const seedFor = (n) => (n === "practiceAreas" ? seed.practiceAreas : n === "caseStudies" ? seed.caseStudies : n === "audit" ? [] : seed[n]);

function load() {
  const out = {};
  for (const n of COLLECTIONS) {
    try { const raw = localStorage.getItem(`${VERSION}:${n}`); out[n] = raw ? JSON.parse(raw) : structuredClone(seedFor(n)); }
    catch { out[n] = structuredClone(seedFor(n)); }
  }
  return out;
}
function save(n, rows) { try { localStorage.setItem(`${VERSION}:${n}`, JSON.stringify(rows)); } catch { /* storage unavailable: demo continues in memory */ } }

export const StoreContext = createContext(null);
export function StoreProvider({ children }) {
  const [data, setData] = useState(load);
  const actor = useCallback(() => { try { return JSON.parse(sessionStorage.getItem("jl-demo-session"))?.email || "visitor"; } catch { return "visitor"; } }, []);
  const write = useCallback((n, rows, entry) => {
    setData((d) => {
      const next = { ...d, [n]: rows };
      save(n, rows);
      if (entry && n !== "audit") {
        const audit = [{ id: `a${Date.now()}${Math.random().toString(36).slice(2, 5)}`, at: new Date().toISOString(), actor: actor(), action: entry, collection: n }, ...d.audit].slice(0, 200);
        next.audit = audit; save("audit", audit);
      }
      return next;
    });
  }, [actor]);
  const api = useMemo(() => ({
    data,
    add: (n, row) => { const r = { id: `${n[0]}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 4)}`, ...row }; write(n, [r, ...data[n]], `create ${r.id}`); return r; },
    update: (n, id, patch) => write(n, data[n].map((r) => (r.id === id ? { ...r, ...patch } : r)), `update ${id}`),
    remove: (n, id) => write(n, data[n].filter((r) => r.id !== id), `delete ${id}`),
    reset: () => { for (const n of COLLECTIONS) { try { localStorage.removeItem(`${VERSION}:${n}`); } catch { /* ignore */ } } setData(load()); },
  }), [data, write]);
  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>;
}
export const useStore = () => useContext(StoreContext);
export const useSettings = () => useStore().data.settings[0];
