import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import { StoreContext, useStore } from "./store.jsx";
const portraits = { "omar-al-hassan": "a", "lina-al-khatib": "b", "khaled-mansour": "c" };

export const consultationStatuses = {
  NEW: "New", IN_PROGRESS: "In Progress", RESOLVED: "Resolved",
};
export const caseStatuses = {
  INTAKE: "Intake", EVALUATION: "Evaluation", ACTIVE: "In Progress", ON_HOLD: "On Hold", CLOSED: "Closed",
};
export const appointmentStatuses = {
  PENDING: "Pending", CONFIRMED: "Confirmed", CANCELLED: "Cancelled", COMPLETED: "Completed",
};
export const fullName = (user) => user?.name || [user?.firstName, user?.lastName].filter(Boolean).join(" ");
const date = (value) => value?.slice(0, 10) || "";
const localDateTime = (value) => {
  const time = new Date(value);
  return new Date(time.getTime() - time.getTimezoneOffset() * 60000).toISOString().slice(0, 23);
};

const adapt = {
  consultations: (r) => ({ ...r, area: r.practiceArea }),
  appointments: (r) => ({ ...r, name: fullName(r.client), lawyerName: fullName(r.lawyer?.user),
    area: r.practiceArea?.name, startsAt: localDateTime(r.startsAt), endsAt: localDateTime(r.endsAt) }),
  cases: (r) => ({ ...r, client: fullName(r.client), lawyer: fullName(r.lawyer?.user),
    area: r.practiceArea?.name, date: date(r.createdAt), notes: r.summary }),
  clients: (r) => ({ ...r, name: fullName(r) }),
  users: (r) => ({ ...r, name: fullName(r) }),
  lawyers: (r) => ({ ...r, name: fullName(r.user), role: r.title, spec: r.practiceAreas.map((p) => p.name).join(", "),
    years: r.yearsExperience, practiceAreaId: r.practiceAreas[0]?.id || "",
    firstName: r.user.firstName, lastName: r.user.lastName, email: r.user.email, phone: r.user.phone }),
  posts: (r) => ({ ...r, published: r.isPublished, date: date(r.publishedAt) }),
  practiceAreas: (r) => ({ ...r, short: r.summary, long: r.description,
    points: [] }),
  audit: (r) => ({ ...r, at: r.createdAt, actor: r.actor?.email || "System", collection: r.entityType }),
};
const adminPath = { inbox: "contact-requests", audit: "audit-logs" };
const adminCollections = ["inbox", "consultations", "appointments", "cases", "clients", "lawyers", "posts", "pages", "settings", "practiceAreas", "caseStudies", "users", "audit"];
const siteCollections = ["pages", "settings", "caseStudies"];
const defaultPages = [
  { id: "about", title: "About JusticeLaw", body: "Explore our practice areas and meet our legal team." },
  { id: "privacy", title: "Privacy Policy", body: "Forms, accounts, documents and messages are stored on the server. Do not submit confidential information while this policy is under review." },
  { id: "terms", title: "Terms and Conditions", body: "Terms are under review. Please use this site for evaluation only." },
  { id: "disclaimer", title: "Legal Disclaimer", body: "This website provides general information. Contact the firm for advice on a specific matter." },
];
const defaultSettings = [{ id: "site", name: "JusticeLaw", email: "", phone: "", address: "",
  heroTitle: "Professional|Legal Services|You Can Trust", heroText: "Legal services for individuals and businesses." }];
const mergeSite = (key, rows) => {
  if (key === "caseStudies") return rows.filter(row => !row.deleted);
  const defaults = key === "pages" ? defaultPages : defaultSettings;
  const byId = new Map(defaults.map((r) => [r.id, r]));
  for (const row of rows) byId.set(row.id, row);
  return [...byId.values()].filter((r) => !r.deleted);
};
export const normalize = (key, rows) => siteCollections.includes(key) ? mergeSite(key, rows)
  : rows.map(adapt[key] || ((row) => row));

export function LiveAdminStore({ children }) {
  const parent = useStore();
  const [data, setData] = useState(() => Object.fromEntries(adminCollections.map((name) => [name, []])));
  const [errors, setErrors] = useState({});
  const [revision, invalidate] = useState(0);
  const [pending, setPending] = useState(() => new Set(adminCollections));
  const load = async (key, isCurrent = () => true) => {
    try {
      if (["inbox", "audit", "appointments", "consultations", "posts"].includes(key)) return;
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
    else await api.adminWrite(adminPath[key] || key, method, id, value);
    invalidate(n => n + 1);
    await Promise.all([load(key), ...(key === "lawyers" || key === "clients" || key === "users"
      ? ["clients", "lawyers", "users"].filter((name) => name !== key).map((name) => load(name)) : [])]);
    if (siteCollections.includes(key) || ["lawyers", "posts", "practiceAreas", "users"].includes(key)) parent.refresh?.();
  };
  return <StoreContext.Provider value={{
    data, errors, pending, revision, reload: load,
    add: (key, value) => write(key, "POST", null, value),
    update: (key, id, value) => write(key, "PATCH", id, value),
    remove: (key, id) => write(key, "DELETE", id),
  }}>{children}</StoreContext.Provider>;
}

export function LivePublicStore({ children }) {
  const [data, setData] = useState(() => ({
    pages: defaultPages,
    settings: defaultSettings, caseStudies: [], practiceAreas: [], posts: [], lawyers: [],
  }));
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let current = true;
    const paths = { practiceAreas: "practice-areas", posts: "articles", lawyers: "lawyers", site: "site-content" };
    setFailed(false);
    Promise.allSettled(Object.entries(paths).map(async ([key, path]) => {
      const result = await api.publicContent(path);
      if (!current) return;
      if (key === "site") {
        setData((d) => ({ ...d, ...Object.fromEntries(siteCollections.map((name) => [name, mergeSite(name, result[name])])) }));
        return;
      }
      const mapped = result.map((row) => {
        if (key === "lawyers") {
          return { portrait: portraits[row.slug], id: row.slug, name: fullName(row.user), role: row.title, bio: row.bio,
            years: row.yearsExperience, spec: row.practiceAreas.map((p) => p.name).join(", ") };
        }
        const item = { ...adapt[key](row), id: row.slug };
        return key === "posts" ? { ...item, published: true } : item;
      });
      setData((d) => ({ ...d, [key]: mapped }));
    })).then(results => {
      if (current) { setFailed(results.some(r => r.status === "rejected")); setLoading(false); }
    });
    return () => { current = false; };
  }, [revision]);
  return <StoreContext.Provider value={{ data, loading, failed, refresh: () => setRevision((n) => n + 1) }}>{children}</StoreContext.Provider>;
}
