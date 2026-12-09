// Usage: node tools/verify/shots-all.mjs <baseUrl> <outDir> [viewportKeys...]  (keys: 1920 1440 768 390)
import { createRequire } from "node:module";
import fs from "node:fs";
const NM = process.env.VERIFY_NODE_MODULES || "/opt/npm-tools/node_modules";
const { chromium } = createRequire(NM + "/")("playwright");
const [base, out, ...keys] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const VP = { 1920: [1920, 1080], 1440: [1440, 900], 768: [768, 1024], 390: [390, 844] };
const pub = [["home", ""], ["about", "about"], ["practice-areas", "practice-areas"], ["practice-detail", "practice-areas/family-law"], ["lawyers", "lawyers"], ["lawyer-profile", "lawyers/omar-al-hassan"], ["cases", "cases"], ["case-detail", "cases/property-dispute-resolution"], ["book", "book"], ["blog", "blog"], ["contact", "contact"], ["login", "login"], ["register", "register"], ["forgot", "forgot-password"], ["privacy", "privacy"], ["404", "nope"]];
const priv = [["admin", "Admin", "admin"], ["admin-cases", "Admin", "admin/cases"], ["admin-consultations", "Admin", "admin/consultations"], ["admin-clients", "Admin", "admin/clients"], ["admin-lawyers", "Admin", "admin/lawyers"], ["admin-blog", "Admin", "admin/blog"], ["admin-settings", "Admin", "admin/settings"], ["client", "Client", "client"], ["lawyer", "Lawyer", "lawyer"]];
const browser = await chromium.launch(); const errs = [];
for (const k of (keys.length ? keys : Object.keys(VP))) {
  const [w, h] = VP[k];
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
  await ctx.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(`${k} ${p.url()} ${e.message}`));
  const shot = async (name, full) => {
    await p.waitForTimeout(350);
    await p.evaluate(() => document.querySelectorAll("img[loading=lazy]").forEach((i) => (i.loading = "eager")));
    await Promise.race([p.evaluate(() => Promise.all([...document.images].map((i) => i.complete ? 1 : new Promise((r) => { i.onload = i.onerror = r; })))), p.waitForTimeout(4000)]);
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (full) { // resize-to-content capture: Playwright fullPage mode drops masked/async-decoded images (e.g. consultation gavel)
      const hh = await p.evaluate(() => document.documentElement.scrollHeight); await p.setViewportSize({ width: w, height: Math.min(hh, 12000) }); await p.waitForTimeout(500);
      await p.screenshot({ path: `${out}/${k}-${name}.png` }); await p.setViewportSize({ width: w, height: h });
    } else await p.screenshot({ path: `${out}/${k}-${name}.png` });
    console.log(k, name, ov > 0 ? `OVERFLOW ${ov}px` : "ok");
  };
  for (const [n, r] of pub) { await p.goto(base + "#/" + r); await shot(n, true); }
  for (const [n, role, r] of priv) {
    await p.goto(base + "#/login"); await p.evaluate(() => sessionStorage.clear()); await p.reload();
    await p.locator("details.demo-box summary").click(); await p.getByRole("button", { name: role, exact: true }).click(); await p.waitForTimeout(800);
    await p.goto(base + "#/" + r); await shot(n, false);
  }
  await ctx.close();
}
await browser.close(); console.log("page errors:", errs.length); errs.slice(0, 10).forEach((e) => console.log(" ", e));
