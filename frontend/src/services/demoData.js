// Clearly fictional public content for backend-less demos (local preview and GitHub Pages).
// Pure data + a tiny router: no JSX, so vite.config.js can import it too.
const areas = ["Corporate Law", "Family Law", "Real Estate", "Civil Litigation"];

export const lawyers = [
  { slug: "alex-morgan", title: "Senior Counsel", yearsExperience: 14, bio: "Fictional sample profile for interface preview only.", user: { firstName: "Alex", lastName: "Morgan" }, practiceAreas: [{ slug: "corporate-law", name: areas[0] }] },
  { slug: "jordan-lee", title: "Associate Counsel", yearsExperience: 9, bio: "Fictional sample profile for interface preview only.", user: { firstName: "Jordan", lastName: "Lee" }, practiceAreas: [{ slug: "family-law", name: areas[1] }] },
];

export const articles = [
  { id: 1, slug: "understanding-contracts", category: "Business", title: "Understanding Commercial Contracts", excerpt: "A sample introduction to common contract terms.", body: "This is fictional demonstration content.\nIt is not legal advice." },
  { id: 2, slug: "planning-consultation", category: "Guidance", title: "Preparing for a Legal Consultation", excerpt: "Questions to consider before meeting a lawyer.", body: "This is fictional demonstration content.\nIt is not legal advice." },
];

export const practiceAreas = areas.map((name, i) => ({ id: i + 1, name, slug: name.toLowerCase().replaceAll(" ", "-") }));

/**
 * Resolve a demo API call. Returns { status, body } like the real backend would.
 * @param {string} method HTTP method
 * @param {string} url path below /api, e.g. "/lawyers/alex-morgan"
 */
export function demoResponse(method, url) {
  if (method !== "GET") return { status: 503, body: { error: "Demo only: forms, login, and database changes are disabled. Nothing was submitted." } };
  if (url === "/auth/me") return { status: 401, body: { error: "Not signed in. The demo has no accounts." } };
  if (url === "/lawyers") return { status: 200, body: lawyers };
  if (url.startsWith("/lawyers/")) { const x = lawyers.find((l) => l.slug === url.slice(9)); return x ? { status: 200, body: x } : { status: 404, body: { error: "Not found" } }; }
  if (url === "/articles") return { status: 200, body: articles };
  if (url.startsWith("/articles/")) { const x = articles.find((a) => a.slug === url.slice(10)); return x ? { status: 200, body: x } : { status: 404, body: { error: "Not found" } }; }
  if (url === "/testimonials") return { status: 200, body: [] }; // No invented client endorsements
  if (url === "/practice-areas") return { status: 200, body: practiceAreas };
  return { status: 503, body: { error: "This feature requires the real backend and database." } };
}
