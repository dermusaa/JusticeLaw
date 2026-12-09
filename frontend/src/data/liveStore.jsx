import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { StoreContext, useStore } from "./store.jsx";
import * as seed from "./seed.js";

export const consultationStatuses = {
  NEW: "New", IN_PROGRESS: "In Progress", RESOLVED: "Resolved",
};
export const caseStatuses = {
  INTAKE: "Intake", EVALUATION: "Evaluation", ACTIVE: "In Progress", ON_HOLD: "On Hold", CLOSED: "Closed",
};
export const fullName = (user) => user?.name || [user?.firstName, user?.lastName].filter(Boolean).join(" ");
const date = (value) => value?.slice(0, 10) || "";

const adapt = {
  consultations: (r) => ({ ...r, area: r.practiceArea }),
  cases: (r) => ({ ...r, client: fullName(r.client), lawyer: fullName(r.lawyer?.user),
    area: r.practiceArea?.name, date: date(r.createdAt), notes: r.summary }),
  clients: (r) => ({ ...r, name: fullName(r) }),
  users: (r) => ({ ...r, name: fullName(r) }),
  lawyers: (r) => ({ ...r, name: fullName(r.user), role: r.title, spec: r.practiceAreas.map((p) => p.name).join(", "),
    years: r.yearsExperience, practiceAreaId: r.practiceAreas[0]?.id || "",
    firstName: r.user.firstName, lastName: r.user.lastName, email: r.user.email, phone: r.user.phone }),
  posts: (r) => ({ ...r, published: r.isPublished, date: date(r.publishedAt) }),
  practiceAreas: (r) => ({ ...r, short: r.summary, long: r.description,
    points: seed.practiceAreas.find((p) => p.id === r.slug)?.points || [] }),
  audit: (r) => ({ ...r, at: r.createdAt, actor: r.actor?.email || "System", collection: r.entityType }),
};
const adminPath = { audit: "audit-logs" };
const adminCollections = ["consultations", "cases", "clients", "lawyers", "posts", "pages", "settings", "practiceAreas", "caseStudies", "users", "audit"];
const siteCollections = ["pages", "settings", "caseStudies"];
const defaultPages = seed.pages.map((row) => row.id === "privacy"
  ? { ...row, body: "This demonstration stores submitted forms and account data on its server. Please use fictional information and avoid submitting confidential material." }
  : row);
const mergeSite = (key, rows) => {
  const defaults = key === "pages" ? defaultPages : seed[key];
  const byId = new Map(defaults.map((r) => [r.id, r]));
  for (const row of rows) byId.set(row.id, row);
  return [...byId.values()].filter((r) => !r.deleted);
};
const normalize = (key, rows) => siteCollections.includes(key) ? mergeSite(key, rows)
  : rows.map(adapt[key] || ((row) => row));

export function LiveAdminStore({ children }) {
  const parent = useStore();
  const [data, setData] = useState(() => Object.fromEntries(adminCollections.map((name) => [name, []])));
  const [errors, setErrors] = useState({});
  const [pending, setPending] = useState(() => new Set(adminCollections));
  const load = async (key, isCurrent = () => true) => {
    try {
      const rows = await api.adminList(adminPath[key] || key);
      if (isCurrent()) {
        setData((previous) => ({ ...previous, [key]: normalize(key, rows) }));
        setErrors((previous) => ({ ...previous, [key]: "" }));
      }
    } catch (error) {
      if (isCurrent()) setErrors((previous) => ({ ...previous, [key]: error.message }));
    } finally {
      if (isCurrent()) setPending((previous) => new Set([...previous].filter((name) => name !== key)));
    }
  };
  useEffect(() => {
    let current = true;
    for (const key of adminCollections) void load(key, () => current);
    return () => { current = false; };
  }, []);
  const write = async (key, method, id, value) => {
    if (key === "users") await api.adminSetUserActive(id, value.isActive);
    else await api.adminWrite(key, method, id, value);
    await Promise.all([load(key), load("audit"), ...(key === "lawyers" || key === "clients" || key === "users"
      ? ["clients", "lawyers", "users"].filter((name) => name !== key).map((name) => load(name)) : [])]);
    if (siteCollections.includes(key) || ["lawyers", "posts", "practiceAreas", "users"].includes(key)) parent.refresh?.();
  };
  return <StoreContext.Provider value={{
    data, errors, pending, reload: load,
    add: (key, value) => write(key, "POST", null, value),
    update: (key, id, value) => write(key, "PATCH", id, value),
    remove: (key, id) => write(key, "DELETE", id),
  }}>{children}</StoreContext.Provider>;
}

export function LivePublicStore({ children }) {
  const [data, setData] = useState(() => ({
    pages: defaultPages,
    settings: seed.settings, caseStudies: seed.caseStudies, practiceAreas: [], posts: [], lawyers: [],
  }));
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let current = true;
    const paths = { practiceAreas: "practice-areas", posts: "articles", lawyers: "lawyers", site: "site-content" };
    Promise.allSettled(Object.entries(paths).map(async ([key, path]) => {
      const result = await api.publicContent(path);
      if (!current) return;
      if (key === "site") {
        setData((d) => ({ ...d, ...Object.fromEntries(siteCollections.map((name) => [name, mergeSite(name, result[name])])) }));
        return;
      }
      const mapped = result.map((row) => {
        if (key === "lawyers") {
          const design = seed.lawyers.find((l) => l.id === row.slug);
          return { ...design, id: row.slug, name: fullName(row.user), role: row.title, bio: row.bio,
            years: row.yearsExperience, spec: row.practiceAreas.map((p) => p.name).join(", ") };
        }
        const item = { ...adapt[key](row), id: row.slug };
        return key === "posts" ? { ...item, published: true } : item;
      });
      setData((d) => ({ ...d, [key]: mapped }));
    })).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [revision]);
  return <StoreContext.Provider value={{ data, loading, refresh: () => setRevision((n) => n + 1) }}>{children}</StoreContext.Provider>;
}
