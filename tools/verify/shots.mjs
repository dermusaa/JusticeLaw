// Usage: node tools/verify/shots.mjs <baseUrl> <outDir> [names...]
import { createRequire } from "node:module";
import fs from "node:fs";
const NM = process.env.VERIFY_NODE_MODULES || "/opt/npm-tools/node_modules";
const { chromium } = createRequire(NM + "/")("playwright");
const [base, out, ...only] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const D = { width: 1440, height: 900 }, M = { width: 390, height: 844 };
const login = (role) => async (p) => { await p.goto(base + "#/login"); await p.reload(); await p.waitForSelector("#l-email"); await p.locator("details.demo-box summary").click(); await p.getByRole("button", { name: role, exact: true }).click(); await p.waitForTimeout(900); };
const shots = [
  ["01-homepage", "#/", D, null, true], ["02-practice-areas", "#/practice-areas", D], ["03-lawyers", "#/lawyers", D], ["04-case-studies", "#/cases", D],
  ["05-consultation-booking", "#/book", D], ["06-client-login", "#/login", D],
  ["07-admin-dashboard", "#/admin", D, login("Admin")], ["08-cases-management", "#/admin/cases", D, login("Admin")],
  ["09-mobile-homepage", "#/", M, null, true], ["10-client-dashboard", "#/client", D, login("Client")], ["11-lawyer-dashboard", "#/lawyer", D, login("Lawyer")],
  ["12-mobile-admin", "#/admin", M, login("Admin")], ["13-case-study-detail", "#/cases/high-profile-defense-case", D], ["14-not-found", "#/nope", D],
];
const browser = await chromium.launch();
const errors = []; const ignore = /fonts\.(googleapis|gstatic)|ERR_TUNNEL_CONNECTION_FAILED/; // sandbox blocks Google Fonts
for (const [name, hash, vp, pre, full] of shots) {
  if (only.length && !only.includes(name)) continue;
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 }); const p = await ctx.newPage(); await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  p.on("console", (m) => m.type() === "error" && errors.push(`${name}: ${m.text()}`)); p.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  p.on("requestfailed", (r) => errors.push(`${name}: request failed ${r.url()}`));
  await p.goto(base); if (pre) await pre(p);
  await p.goto(base + hash); await p.reload(); await p.waitForTimeout(700);
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } window.scrollTo(0, 0); await Promise.all([...document.images].map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; }))); }); await p.waitForTimeout(300);
  const ov = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await p.screenshot({ path: `${out}/${name}.png`, fullPage: !!full });
  console.log(name, ov > 0 ? `OVERFLOW ${ov}px` : "ok");
  await ctx.close();
}
await browser.close();
const real = errors.filter((e) => !ignore.test(e)); console.log("console/page errors (excluding blocked Google Fonts):", real.length); real.slice(0, 20).forEach((e) => console.log(" ", e));
