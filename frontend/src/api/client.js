// Production uses relative API requests. An explicit API URL is supported for local development.
// The GitHub Pages build uses neither setting and stays in demo mode.
// Contract follows backend/src: cookie session (HttpOnly), X-CSRF-Token header from /auth/me or /auth/login.
const sameOrigin = import.meta.env.VITE_SAME_ORIGIN === "true";
const BASE = sameOrigin ? "" : (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
export const apiEnabled = sameOrigin || BASE !== "";
const CSRF_KEY = "jl-csrf";
const getCsrf = () => {
  try {
    return sessionStorage.getItem(CSRF_KEY) || "";
  } catch {
    return "";
  }
};
const setCsrf = (t) => {
  try {
    t
      ? sessionStorage.setItem(CSRF_KEY, t)
      : sessionStorage.removeItem(CSRF_KEY);
  } catch {
    /* ignore */
  }
};

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.status = status;
    this.fields = fields || {};
  }
}

async function request(path, { method = "GET", body, file } = {}) {
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      credentials: "include",
      headers: {
        ...(file ? { "Content-Type": "application/pdf" } : body ? { "Content-Type": "application/json" } : {}),
        ...(method !== "GET" && getCsrf() ? { "X-CSRF-Token": getCsrf() } : {}),
      },
      body: body ? JSON.stringify(body) : file,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Please try again.", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new ApiError(
      data.error || "Request failed.",
      res.status,
      data.fields,
    );
  return data;
}

export const api = {
  changePassword: (body) => request("/auth/change-password", { method: "POST", body }),
  officeContacts: () => request("/office"),
  officeHistory: (id, before, q = "") => request("/office/" + encodeURIComponent(id) + "?" + new URLSearchParams({ q, ...(before ? { before } : {}) })),
  officeSend: (id, body) => request("/office/" + encodeURIComponent(id), { method: "POST", body: { body } }),
  readNotification: id => request("/portal/notifications/" + encodeURIComponent(id), { method: "PATCH" }),
  startThread: (id) => request("/portal/cases/" + encodeURIComponent(id) + "/conversation", { method: "POST" }),
  documents: () => request("/documents"),
  documentAction: (id, action) => request("/documents/" + encodeURIComponent(id), { method: "PATCH", body: { action } }),
  records: (key, params) => request("/admin/records/" + key + "?" + new URLSearchParams(params)),
  history: (id, params) => request("/portal/conversations/" + encodeURIComponent(id) + "/messages?" + new URLSearchParams(params)),
  upload: (id, file, previous) => request("/documents/" + encodeURIComponent(id) + "?name=" + encodeURIComponent(file.name) + (previous ? "&previous=" + encodeURIComponent(previous) : ""), { method: "POST", file }),
  download: async (id) => {
    const response = await fetch(BASE + "/api/documents/" + encodeURIComponent(id), { credentials: "include" });
    if (!response.ok) throw new Error("Document unavailable. Check your session and try again.");
    return response.blob();
  },
  contact: (body) => request("/contact", { method: "POST", body }),
  register: (body) => request("/auth/register", { method: "POST", body }),
  recover: (email) => request("/auth/forgot-password", { method: "POST", body: { email } }),
  verify: (token) => request("/auth/verify-email", { method: "POST", body: { token } }),
  resetPassword: (body) => request("/auth/reset-password", { method: "POST", body }),
  profile: (body) => request("/auth/profile", { method: "PATCH", body }),
  publicContent: (path) => request(`/${path}`),
  adminList: (collection) => request(`/admin/${collection}`),
  adminWrite: (collection, method, id, body) =>
    request(`/admin/${collection}${id ? `/${encodeURIComponent(id)}` : ""}`, { method, body }),
  async login(email, password, code) {
    const r = await request("/auth/login", {
      method: "POST",
      body: { email, password, code },
    });
    setCsrf(r.csrfToken);
    return r.user;
  },
  async me() {
    const r = await request("/auth/me");
    setCsrf(r.csrfToken || "");
    return r.user || null;
  },
  async logout() {
    await request("/auth/logout", { method: "POST" });
    setCsrf("");
  },
  consultation: (v) =>
    request("/consultations", {
      method: "POST",
      body: {
        name: v.name,
        email: v.email,
        phone: v.phone,
        practiceArea: v.area,
        message: v.message,
        website: v.website || undefined,
      },
    }),
  cases: () => request("/cases"),
  portal: () => request("/portal"),
  sendMessage: (id, body) => request(`/portal/conversations/${encodeURIComponent(id)}/messages`, { method: "POST", body: { body } }),
  caseStatus: (id, status) => request(`/cases/${encodeURIComponent(id)}/status`, { method: "PATCH", body: { status } }),
  caseUpdate: (id, message) => request(`/cases/${encodeURIComponent(id)}/updates`, { method: "POST", body: { message } }),

  adminStats: () => request("/admin/stats"),

  adminUsers: () => request("/admin/users"),
  adminSetUserActive: (id, isActive) =>
    request(`/admin/users/${encodeURIComponent(id)}/active`, { method: "PATCH", body: { isActive } }),

  adminConsultations: () => request("/admin/consultations"),

  adminSetConsultationStatus: (id, status) =>
    request(`/admin/consultations/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: { status },
    }),
};
