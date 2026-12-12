// CONTRACT STUB, not the real backend. In-memory server that mimics backend/src's HTTP contract
// (cookie session, X-CSRF-Token, Origin check, zod-like consultation validation, honeypot) so the
// frontend API client can be tested without Express/Prisma/PostgreSQL. Usage: node stub-api.mjs [port] [origin]
import http from "node:http"; import crypto from "node:crypto";
const port = +process.argv[2] || 4000, ORIGIN = process.argv[3] || "http://localhost:4174";
const AREAS = ["Criminal Law", "Family Law", "Business Law", "Real Estate Law", "Civil Litigation", "Employment Law"];
const USERS = { "admin@stub.test": { id: "u1", email: "admin@stub.test", name: "Stub Admin", role: "ADMIN" }, "client@stub.test": { id: "u2", email: "client@stub.test", name: "Stub Client", role: "CLIENT" } };
const PASS = "Stub-pass-1"; const sessions = new Map(); const consultations = []; const log = [];
const parse = (req) => new Promise((r) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { try { r(b ? JSON.parse(b) : {}); } catch { r({}); } }); });
http.createServer(async (req, res) => {
  const send = (code, obj, h = {}) => { res.writeHead(code, { "Content-Type": "application/json", "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "Content-Type, X-CSRF-Token", "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE", ...h }); res.end(JSON.stringify(obj)); };
  if (req.method === "OPTIONS") return send(204, {});
  const url = new URL(req.url, "http://x"); const origin = req.headers.origin;
  if (url.pathname === "/__test/state") return send(200, { consultations, log });
  if (origin && origin !== ORIGIN) return send(403, { error: "Forbidden origin." });
  const sid = (req.headers.cookie || "").match(/jl_sid=([^;]+)/)?.[1]; const sess = sid && sessions.get(sid);
  const csrf = sid ? "csrf-" + crypto.createHash("sha256").update(sid).digest("hex").slice(0, 16) : null;
  const body = req.method === "GET" ? {} : await parse(req); log.push(`${req.method} ${url.pathname}`);
  if (sess && req.method !== "GET" && req.headers["x-csrf-token"] !== csrf) return send(403, { error: "Invalid CSRF token." });
  if (url.pathname === "/api/auth/me") return send(200, sess ? { user: sess, csrfToken: csrf } : { user: null });
  if (url.pathname === "/api/auth/login") {
    const u = USERS[String(body.email || "").toLowerCase()]; if (!u || body.password !== PASS) return send(401, { error: "Invalid email or password." });
    const id = crypto.randomBytes(16).toString("hex"); sessions.set(id, u); const c2 = "csrf-" + crypto.createHash("sha256").update(id).digest("hex").slice(0, 16);
    return send(200, { user: u, csrfToken: c2 }, { "Set-Cookie": `jl_sid=${id}; HttpOnly; Path=/; SameSite=Lax` });
  }
  if (url.pathname === "/api/auth/logout") { sessions.delete(sid); return send(200, { ok: true }, { "Set-Cookie": "jl_sid=; Max-Age=0; Path=/" }); }
  if (url.pathname === "/api/practice-areas") return send(200, AREAS.map((name) => ({
    name, slug: name.toLowerCase().replaceAll(" ", "-"), summary: name, description: name, icon: "scales",
  })));
  if (url.pathname === "/api/articles" || url.pathname === "/api/lawyers") return send(200, []);
  if (url.pathname === "/api/site-content") return send(200, { pages: [], settings: [], caseStudies: [] });
  if (url.pathname === "/api/consultations" && req.method === "POST") {
    const f = {}; if (String(body.name || "").trim().length < 2) f.name = "Too short."; if (!/^\S+@\S+\.\S{2,}$/.test(body.email || "")) f.email = "Invalid email.";
    if (!/^[+\d][\d\s().-]{6,19}$/.test(String(body.phone || "").trim())) f.phone = "Invalid phone."; if (!AREAS.includes(body.practiceArea)) f.practiceArea = "Invalid option."; if (String(body.message || "").trim().length < 10) f.message = "Too short.";
    if (Object.keys(f).length) return send(400, { error: "Please check the form fields.", fields: f });
    if (body.website) return send(201, { ok: true }); consultations.push({ name: body.name, practiceArea: body.practiceArea }); return send(201, { ok: true });
  }
  send(404, { error: "Not found." });
}).listen(port, "127.0.0.1", () => console.log("stub api on", port));
