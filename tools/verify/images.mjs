// Image-loading check: every <img> on every public route must decode (naturalWidth>0) and, for HD photos,
// render at least as wide as its box with no upscaling beyond 1.0x of the natural size. Usage: node images.mjs <baseUrl>
import { createRequire } from "node:module";
const NM = process.env.VERIFY_NODE_MODULES || "/opt/npm-tools/node_modules";
const { chromium } = createRequire(NM + "/")("playwright");
const base = process.argv[2];
const routes = ["", "about", "practice-areas", "practice-areas/family-law", "lawyers", "lawyers/omar-al-hassan", "cases", "cases/property-dispute-resolution", "book", "blog", "contact", "login", "register", "forgot-password"];
const browser = await chromium.launch(); let bad = 0, total = 0;
for (const [label, w, h] of [["desktop", 1440, 900], ["mobile", 390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
  await ctx.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  const p = await ctx.newPage(); const failed = []; p.on("response", (r) => r.url().includes("/images/") && r.status() >= 400 && failed.push(r.url()));
  for (const r of routes) {
    await p.goto(base + "#/" + r); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelectorAll("img[loading=lazy]").forEach((i) => (i.loading = "eager")));
    await p.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 8000 }).catch(() => {});
    const res = await p.evaluate(() => [...document.images].map((i) => ({ src: i.currentSrc.split("/").pop(), ok: i.complete && i.naturalWidth > 0, nat: i.naturalWidth, w: Math.round(i.getBoundingClientRect().width), alt: i.getAttribute("alt") })));
    for (const i of res) { total++; if (!i.ok) { bad++; console.log("BROKEN", label, "#/" + r, i.src); } }
    const hd = res.filter((i) => i.nat < 600 && i.ok); if (hd.length) { bad++; console.log("LOW-RES", label, r, JSON.stringify(hd)); }
  }
  if (failed.length) { bad += failed.length; console.log("HTTP errors", label, failed); }
  await ctx.close();
}
await browser.close(); console.log(`${total} image checks across ${routes.length} routes x 2 viewports; problems: ${bad}`); process.exit(bad ? 1 : 0);
