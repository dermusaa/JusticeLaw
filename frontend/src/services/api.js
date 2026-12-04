// All HTTP calls live here so UI components never use fetch directly.
import { demoResponse } from "./demoData.js";

// Static builds (GitHub Pages) have no backend: answer from fictional demo data instead.
const STATIC_DEMO = import.meta.env.VITE_STATIC_DEMO === "1";
let csrfToken = null;
export const setCsrfToken = (t) => { csrfToken = t; };

async function request(path, { method = "GET", body } = {}) {
  if (STATIC_DEMO) {
    const { status, body: data } = demoResponse(method, path.split("?")[0]);
    if (status >= 400) { const e = new Error(data.error); e.status = status; throw e; }
    return structuredClone(data);
  }
  const headers = { "Content-Type": "application/json" };
  if (csrfToken && method !== "GET") headers["X-CSRF-Token"] = csrfToken;
  const res = await fetch(`/api${path}`, { method, credentials: "include", headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || `Request failed (${res.status})`); e.fields = data.fields; e.status = res.status; throw e; }
  return data;
}
const post = (path, body) => request(path, { method: "POST", body });
const patch = (path, body) => request(path, { method: "PATCH", body });

export const api = {
  // public content
  practiceAreas: () => request("/practice-areas"),
  testimonials: () => request("/testimonials"),
  articles: () => request("/articles"),
  article: (slug) => request(`/articles/${slug}`),
  lawyers: () => request("/lawyers"),
  lawyer: (slug) => request(`/lawyers/${slug}`),
  contact: (data) => post("/contact", data),
  // auth
  me: () => request("/auth/me"),
  login: (data) => post("/auth/login", data),
  logout: () => post("/auth/logout"),
  register: (data) => post("/auth/register", data),
  verifyEmail: (token) => post("/auth/verify-email", { token }),
  forgotPassword: (email) => post("/auth/forgot-password", { email }),
  resetPassword: (token, password) => post("/auth/reset-password", { token, password }),
  changePassword: (data) => post("/auth/change-password", data),
  updateProfile: (data) => patch("/auth/profile", data),
  deleteAccount: (password) => post("/auth/delete-account", { password }),
  // cases
  cases: () => request("/cases"),
  caseById: (id) => request(`/cases/${id}`),
  addCaseUpdate: (id, data) => post(`/cases/${id}/updates`, data),
  addCaseNote: (id, body) => post(`/cases/${id}/notes`, { body }),
  setCaseStatus: (id, status) => patch(`/cases/${id}/status`, { status }),
  // admin
  adminStats: () => request("/admin/stats"),
  adminUsers: () => request("/admin/users"),
  adminSetUserActive: (id, isActive) => patch(`/admin/users/${id}/active`, { isActive }),
  adminContacts: () => request("/admin/contact-requests"),
  adminSetContactStatus: (id, status) => patch(`/admin/contact-requests/${id}`, { status }),
  adminAudit: () => request("/admin/audit-logs"),
};
