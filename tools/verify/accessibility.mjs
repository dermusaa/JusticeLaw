import { fixtureRequire } from "./fixture.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const routes = {
  public: ["", "about", "practice-areas", "practice-areas/family-law", "lawyers", "lawyers/test-lawyer",
    "cases", "cases/sample", "blog", "blog/sample", "contact", "book", "search", "privacy", "terms",
    "disclaimer", "register", "login", "forgot-password", "verify-email", "reset-password", "missing"],
  client: ["client","client/cases","client/documents","client/consultations","client/messages","client/notifications","client/profile"],
  lawyer: ["lawyer","lawyer/cases","lawyer/clients","lawyer/appointments","lawyer/documents","lawyer/messages","lawyer/calendar","lawyer/notifications","lawyer/profile"],
  admin: ["admin","admin/inbox","admin/consultations","admin/appointments","admin/documents","admin/cases",
    "admin/clients","admin/lawyers","admin/blog","admin/pages","admin/settings","admin/settings#audit"],
};
const source = readFileSync(fixtureRequire.resolve("axe-core/axe.min.js"), "utf8");
export const issues = [];
export async function checkPages(page, role) {
  if (process.env.QUICK === "1") return;
  await page.evaluate(source);
  for (const route of routes[role]) {
    await page.evaluate(path => {
      history.pushState({}, "", "/" + path);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }, route.split("#")[0]);
    await page.waitForTimeout(200);
    await page.locator("main").first().waitFor();
    assert.equal(new URL(page.url()).pathname, "/" + route.split("#")[0]);
    if (route.endsWith("#audit")) {
      await page.getByText("Audit Log", { exact: true }).click();
      await page.getByText("Last 24 hours", { exact: true }).waitFor();
    }
    await page.waitForFunction(() => ![...document.querySelectorAll('[role="status"]')].some(el => /Loading/.test(el.textContent)));
    const body = await page.locator("main").innerText();
    assert.ok(body.trim() && !/Unable to display this page|Internal server error/.test(body),route);
    if (route !== "missing") assert.ok(!body.includes("Page not found"), route);
    for (const width of [375,768,1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(60);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (overflow > 0) issues.push({ route, width, overflow });
      if (width === 768) continue;
      const violations = await page.evaluate(async () => (await window.axe.run()).violations.map(({id,nodes}) =>
        [id, nodes.slice(0,3).map(n=>n.target)]));
      if (violations.length) issues.push({ route, width, violations });
      console.log("AXE",width,route || "home",JSON.stringify(violations));
    }
  }
}
