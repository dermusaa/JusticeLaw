// Optional full-stack mode. Active only when the build sets VITE_API_URL (e.g. https://api.example.com).
// Without it the site runs in pure demo mode (GitHub Pages) and nothing here is called.
// Contract follows backend/src: cookie session (HttpOnly), X-CSRF-Token header from /auth/me or /auth/login.
const BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
export const apiEnabled = BASE !== "";
const CSRF_KEY = "jl-csrf";
const getCsrf = () => { try { return sessionStorage.getItem(CSRF_KEY) || ""; } catch { return ""; } };
const setCsrf = (t) => { try { t ? sessionStorage.setItem(CSRF_KEY, t) : sessionStorage.removeItem(CSRF_KEY); } catch { /* ignore */ } };

export class ApiError extends Error {
  constructor(message, status, fields) { super(message); this.status = status; this.fields = fields || {}; }
}

async function request(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method, credentials: "include",
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(method !== "GET" && getCsrf() ? { "X-CSRF-Token": getCsrf() } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch { throw new ApiError("Cannot reach the server. Please try again.", 0); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || "Request failed.", res.status, data.fields);
  return data;
}

export const api = {
  async login(email, password) { const r = await request("/auth/login", { method: "POST", body: { email, password } }); setCsrf(r.csrfToken); return r.user; },
  async me() { const r = await request("/auth/me"); setCsrf(r.csrfToken || ""); return r.user || null; },
  async logout() { try { await request("/auth/logout", { method: "POST" }); } finally { setCsrf(""); } },
  consultation: (v) => request("/consultations", { method: "POST", body: { name: v.name, email: v.email, phone: v.phone, practiceArea: v.area, message: v.message, website: v.website || undefined } }),
  cases: () => request("/cases"),
};
