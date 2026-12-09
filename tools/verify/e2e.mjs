// Behavioural checks against a served build. Usage: node tools/verify/e2e.mjs <baseUrl>
import { createRequire } from "node:module";
const NM = process.env.VERIFY_NODE_MODULES || "/opt/npm-tools/node_modules";
const { chromium } = createRequire(NM + "/")("playwright");
const base = process.argv[2]; const results = []; const jserrors = [];
const t = async (name, fn) => { try { await fn(); results.push([name, true]); } catch (e) { results.push([name, false, String(e.message).split("\n")[0]]); } };
const ok = (c, m) => { if (!c) throw new Error(m); };
const browser = await chromium.launch();
const mk = async (vp = { width: 1280, height: 800 }) => { const c = await browser.newContext({ viewport: vp, reducedMotion: "reduce" }); const p = await c.newPage(); await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort()); p.on("pageerror", (e) => jserrors.push(e.message)); return p; };
const login = async (p, role) => { await p.goto(base + "#/login"); await p.reload(); await p.locator("details.demo-box summary").click(); await p.getByRole("button", { name: role, exact: true }).click(); await p.waitForTimeout(800); };

const p = await mk();
await t("home renders hero + 4 stats + 6 practice cards", async () => { await p.goto(base); ok(await p.locator("h1").innerText().then((x) => /Professional/.test(x)), "h1"); ok((await p.locator(".stats div").count()) === 4, "stats"); ok((await p.locator(".practice").count()) === 6, "cards"); });
await t("direct deep link + refresh works (practice area detail)", async () => { await p.goto(base + "#/practice-areas/family-law"); await p.reload(); ok(await p.locator("h1").innerText() === "Family Law", "title"); });
await t("unknown route shows custom 404", async () => { await p.goto(base + "#/does-not-exist"); await p.reload(); ok(/404/.test(await p.locator("main").innerText()), "404"); });
await t("every public route renders without 404", async () => { for (const r of ["", "about", "practice-areas", "lawyers", "lawyers/omar-al-hassan", "cases", "cases/property-dispute-resolution", "blog", "blog/understanding-commercial-contracts", "contact", "book", "privacy", "terms", "disclaimer", "login", "register", "forgot-password", "verify-email"]) { await p.goto(base + "#/" + r); await p.reload(); const txt = await p.locator("#root").innerText(); ok(!/Page not found/.test(txt) && txt.length > 50, `route /${r}`); } });
await t("practice cards link to dedicated pages (6)", async () => { await p.goto(base + "#/practice-areas"); await p.reload(); for (const h of await p.locator(".practice").evaluateAll((a) => a.map((x) => x.getAttribute("href")))) { await p.goto(base + h); await p.reload(); ok(await p.locator("h1").count() === 1 && !/not found/i.test(await p.locator("h1").innerText()), h); } });
await t("Read Case buttons open case study detail (3)", async () => { await p.goto(base + "#/cases"); await p.reload(); const n = await p.locator(".readcase").count(); ok(n === 3, "3 buttons"); await p.locator(".readcase").first().click(); await p.waitForTimeout(300); ok(/Outcome/.test(await p.locator("main").innerText()), "detail"); });

await t("booking form: empty submit shows 5 validation errors", async () => { await p.goto(base + "#/book"); await p.reload(); await p.getByRole("button", { name: /Book Consultation/ }).click(); ok((await p.locator(".form-card .err").count()) === 5, "errors"); });
await t("booking form: bad email rejected", async () => { await p.locator("#cf-name").fill("Test User"); await p.locator("#cf-email").fill("nope"); await p.locator("#cf-phone").fill("+1 555 0100"); await p.locator("#cf-area").selectOption({ index: 1 }); await p.locator("#cf-message").fill("This is a demo message."); await p.getByRole("button", { name: /Book Consultation/ }).click(); ok(/valid email/.test(await p.locator(".form-card").innerText()), "email msg"); });
await t("booking form: honeypot submission is not stored", async () => { await p.locator("#cf-email").fill("ok@demo.test"); await p.locator(".hp input").evaluate((el) => { const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; s.call(el, "spam"); el.dispatchEvent(new Event("input", { bubbles: true })); }); await p.getByRole("button", { name: /Book Consultation/ }).click(); await p.waitForTimeout(300); const n = await p.evaluate(() => JSON.parse(localStorage.getItem("jl-demo-v1:consultations") || "[]").length); ok(n === 0, `stored ${n}`); });
await t("booking form: valid submit shows loading then success and stores", async () => { await p.reload(); await p.locator("#cf-name").fill("Test User"); await p.locator("#cf-email").fill("test.user@demo.test"); await p.locator("#cf-phone").fill("+1 555 0100"); await p.locator("#cf-area").selectOption("Family Law"); await p.locator("#cf-message").fill("I need advice on a demo matter."); await p.getByRole("button", { name: /Book Consultation/ }).click(); ok(await p.getByRole("button", { name: /Sending/ }).count() === 1, "loading state"); await p.getByText("Request received").waitFor({ timeout: 3000 }); });

await t("route guard: /admin without login redirects to login", async () => { const q = await mk(); await q.goto(base + "#/admin"); await q.reload(); await q.waitForTimeout(300); ok(/login/.test(q.url()), q.url()); });
await t("login rejects wrong password", async () => { const q = await mk(); await q.goto(base + "#/login"); await q.reload(); await q.locator("#l-email").fill("admin@demo.justicelaw.test"); await q.locator("#l-pw").fill("wrong"); await q.getByRole("button", { name: "Login", exact: true }).click(); await q.getByText("Invalid email or password.").waitFor({ timeout: 2000 }); });
await t("password visibility toggle works", async () => { const q = await mk(); await q.goto(base + "#/login"); await q.reload(); await q.getByRole("button", { name: "Show password" }).click(); ok(await q.locator("#l-pw").getAttribute("type") === "text", "type"); });

const a = await mk(); await login(a, "Admin");
await t("admin sees consultation submitted on public form (same browser storage)", async () => { await a.evaluate((x) => localStorage.setItem("jl-demo-v1:consultations", x), await p.evaluate(() => localStorage.getItem("jl-demo-v1:consultations"))); await a.goto(base + "#/admin/consultations"); await a.reload(); ok(/test\.user@demo\.test/.test(await a.locator("main, .dash-body").first().innerText()), "row missing"); });
await t("admin case CRUD: add -> search -> edit -> delete", async () => {
  await a.goto(base + "#/admin/cases"); await a.reload();
  await a.getByRole("button", { name: /Add Case/ }).click(); await a.getByRole("button", { name: "Save" }).click(); ok(await a.locator(".modal .err").count() >= 3, "required validation");
  await a.locator("#m-title").fill("Zeta Test Case"); await a.locator("#m-clientId").selectOption({ index: 1 }); await a.locator("#m-area").selectOption({ index: 1 }); await a.getByRole("button", { name: "Save" }).click(); await a.waitForTimeout(500);
  ok(await a.getByText("Zeta Test Case").count() === 1, "added");
  await a.locator("#s-cases").fill("zeta"); ok(await a.locator("tbody tr").count() === 1, "search");
  await a.getByRole("button", { name: /Edit Zeta/ }).click(); await a.locator("#m-status").selectOption("Closed"); await a.getByRole("button", { name: "Save" }).click(); await a.waitForTimeout(500); ok(await a.locator(".badge-green").count() === 1, "edited to Closed");
  await a.getByRole("button", { name: /Delete Zeta/ }).click(); await a.getByRole("button", { name: "Delete", exact: true }).click(); ok(await a.getByText("Zeta Test Case").count() === 0, "deleted");
});
await t("status filter works (Closed -> 1 row)", async () => { await a.locator("#s-cases").fill(""); await a.locator("#f-cases").selectOption("Closed"); ok(await a.locator("tbody tr").count() === 1, "filter"); });
await t("persistence: added client survives reload", async () => { await a.goto(base + "#/admin/clients"); await a.reload(); await a.getByRole("button", { name: /Add Client/ }).click(); await a.locator("#m-name").fill("Persist Person"); await a.locator("#m-email").fill("pp@demo.test"); await a.getByRole("button", { name: "Save" }).click(); await a.waitForTimeout(500); await a.reload(); await a.getByText("Persist Person").waitFor({ timeout: 3000 }); ok(await a.getByText("Persist Person").count() === 1, "gone"); });
await t("audit log records admin actions", async () => { await a.goto(base + "#/admin/settings"); await a.reload(); await a.getByRole("tab", { name: "Audit Log" }).click(); ok(await a.locator("tbody tr").count() >= 3, "entries"); });
await t("settings edit changes homepage headline", async () => { await a.goto(base + "#/admin/settings"); await a.reload(); await a.locator("#st-heroText").fill("Edited from admin."); await a.getByRole("button", { name: "Save settings" }).click(); await a.goto(base + "#/"); await a.reload(); ok(/Edited from admin/.test(await a.locator(".hero").innerText()), "hero"); });
await t("admin cannot open client portal (role guard)", async () => { await a.goto(base + "#/client"); await a.reload(); await a.waitForTimeout(300); ok(/login/.test(a.url()), a.url()); });

const c = await mk(); await login(c, "Client");
await t("client sees only own case (Property Dispute), not others", async () => { await c.goto(base + "#/client/cases"); await c.reload(); const tx = await c.locator(".dash-body").innerText(); ok(/Property Dispute/.test(tx) && !/Divorce|Corporate Contract|Criminal Defense/.test(tx), "scoping"); });
await t("client cannot open admin or lawyer dashboards", async () => { for (const r of ["admin", "lawyer"]) { await c.goto(base + "#/" + r); await c.reload(); await c.waitForTimeout(250); ok(/login/.test(c.url()), r); } });
await t("client can send message to lawyer", async () => { await c.goto(base + "#/client/messages"); await c.reload(); await c.locator("#msg").fill("Hello from test"); await c.getByRole("button", { name: "Send" }).click(); ok(await c.getByText("Hello from test").count() === 1, "msg"); });
await t("client document upload rejects bad file type", async () => { await c.goto(base + "#/client/documents"); await c.reload(); await c.locator("#doc-name").fill("virus.exe"); await c.getByRole("button", { name: "Add document" }).click(); ok(/Allowed types/.test(await c.locator("body").innerText()), "msg"); });
await t("logout ends session", async () => { await c.getByRole("button", { name: "Logout" }).first().click(); await c.goto(base + "#/client"); await c.reload(); await c.waitForTimeout(250); ok(/login/.test(c.url()), "still in"); });

const l = await mk(); await login(l, "Lawyer");
await t("lawyer sees assigned cases only and can update status", async () => { await l.goto(base + "#/lawyer/cases"); await l.reload(); const tx = await l.locator(".dash-body").innerText(); ok(/Property Dispute/.test(tx) && /Criminal Defense/.test(tx) && !/Divorce Settlement/.test(tx), "scoping"); await l.locator("select").first().selectOption("Closed"); ok(await l.locator(".badge-green").count() === 1, "status"); });
await t("lawyer calendar renders", async () => { await l.goto(base + "#/lawyer/calendar"); await l.reload(); await l.locator(".cal-c").first().waitFor({ timeout: 3000 }); ok(await l.locator(".cal-c").count() >= 28, "cells"); });

const m = await mk({ width: 375, height: 800 });
await t("mobile hamburger opens and closes menu", async () => { await m.goto(base); await m.reload(); ok(!(await m.locator(".nav-links").isVisible()), "hidden"); await m.getByRole("button", { name: "Open menu" }).click(); ok(await m.locator(".nav-links").isVisible(), "open"); await m.getByRole("link", { name: "Lawyers", exact: true }).first().click(); await m.waitForTimeout(300); ok(!(await m.locator(".nav-links").isVisible()), "closed after nav"); });
await t("mobile admin sidebar toggles", async () => { await login(m, "Admin"); await m.goto(base + "#/admin"); await m.reload(); await m.getByRole("button", { name: "Open navigation" }).click(); await m.waitForTimeout(350); ok((await m.locator(".side").boundingBox()).x >= 0, "sidebar visible"); });
await t("no horizontal overflow at 375/390/768/1024/1440/1920 on 8 routes", async () => { const bad = []; for (const w of [375, 390, 768, 1024, 1440, 1920]) { const q = await mk({ width: w, height: 900 }); for (const r of ["", "practice-areas", "lawyers", "cases", "book", "login", "contact", "cases/high-profile-defense-case"]) { await q.goto(base + "#/" + r); await q.reload(); await q.waitForTimeout(150); const o = await q.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) bad.push(`${w}:${r}:+${o}`); } await q.context().close(); } ok(!bad.length, bad.join(" ")); });
await t("no uncaught JS errors during all tests", async () => ok(!jserrors.length, jserrors.slice(0, 3).join(" | ")));

await browser.close();
let f = 0; for (const [n, pass, msg] of results) { console.log(pass ? "PASS" : "FAIL", n, pass ? "" : "-> " + msg); if (!pass) f++; }
console.log(`\n${results.length - f}/${results.length} passed`); process.exit(f ? 1 : 0);
