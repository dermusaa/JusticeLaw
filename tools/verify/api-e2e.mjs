// Frontend API-mode checks against the CONTRACT STUB (stub-api.mjs), not the real backend.
// Usage: node api-e2e.mjs <frontendBaseUrl> <stubUrl>
import { createRequire } from "node:module";
const NM = process.env.VERIFY_NODE_MODULES || "/opt/npm-tools/node_modules";
const browserType = createRequire(NM + "/")("playwright")[process.argv[4] || "chromium"];
const [base, stub] = process.argv.slice(2); const results = [];
const t = async (n, fn) => { try { await fn(); results.push([n, true]); } catch (e) { results.push([n, false, String(e.message).split("\n")[0]]); } };
const ok = (c, m) => { if (!c) throw new Error(m); };
const state = () => fetch(stub + "/__test/state").then((r) => r.json());
const browser = await browserType.launch(); const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
await ctx.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort()); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await t("login page hides demo access in API mode", async () => { await p.goto(base + "#/login"); await p.waitForLoadState("networkidle"); await p.waitForSelector("#l-email"); ok((await p.locator("details.demo-box").count()) === 0, "demo box visible"); });
await t("wrong password is rejected by the server", async () => { await p.locator("#l-email").fill("admin@stub.test"); await p.locator("#l-pw").fill("nope"); await p.getByRole("button", { name: "Login" }).click(); await p.locator(".err").waitFor({ timeout: 4000 }); ok(/Invalid/.test(await p.locator(".err").innerText()), "no error"); });
await t("valid login stores cookie session and routes admin to /admin", async () => { await p.locator("#l-pw").fill("Stub-pass-1"); await p.getByRole("button", { name: "Login" }).click(); await p.waitForURL(/#\/admin/, { timeout: 4000 }); const ck = await ctx.cookies(stub); ok(ck.some((c) => c.name === "jl_sid" && c.httpOnly), "no httpOnly cookie"); });
await t("consultation booking: invalid data is rejected, nothing stored", async () => { await p.goto(base + "#/book"); await p.waitForLoadState("networkidle"); await p.locator("#cf-name").fill("Al"); await p.locator("#cf-email").fill("a@b.co"); await p.locator("#cf-phone").fill("+1 555 0100"); await p.locator("#cf-area").selectOption({ index: 1 }); await p.locator("#cf-message").fill("short"); await p.getByRole("button", { name: /Book Consultation/ }).click(); await p.waitForTimeout(300); ok((await state()).consultations.length === 0, "stored invalid"); });
await t("consultation booking: valid request reaches the API (with CSRF while signed in)", async () => { await p.locator("#cf-message").fill("I need advice on a property boundary dispute."); await p.waitForTimeout(10500); await p.getByRole("button", { name: /Book Consultation/ }).click(); await p.getByText("Request received").waitFor({ timeout: 4000 }); const s = await state(); ok(s.consultations.length === 1 && /Law/.test(s.consultations[0].practiceArea), "not stored: " + JSON.stringify(s.consultations)); });
await t("logout hits the API and ends the session", async () => { await p.goto(base + "#/admin"); await p.waitForLoadState("networkidle"); await p.getByRole("button", { name: "Logout" }).first().click(); await p.waitForTimeout(500); ok((await state()).log.includes("POST /api/auth/logout"), "no logout call"); await p.goto(base + "#/admin"); await p.waitForLoadState("networkidle"); await p.reload({ waitUntil: "networkidle" }); ok(/login/.test(p.url()), p.url()); });
await t("no uncaught JS errors", async () => ok(!errs.length, errs.slice(0, 2).join(" | ")));
await browser.close(); let f = 0; for (const [n, pass, m] of results) { console.log(pass ? "PASS" : "FAIL", n, pass ? "" : "-> " + m); if (!pass) f++; }
console.log(`\n${results.length - f}/${results.length} passed (against contract stub)`); process.exit(f ? 1 : 0);
