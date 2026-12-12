import { Router } from "express";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const pages = new Map(Object.entries({
  "/": "Professional Legal Services", "/about": "About us", "/practice-areas": "Practice areas",
  "/lawyers": "Our lawyers", "/cases": "Case studies", "/blog": "Legal insights",
  "/contact": "Contact us", "/book": "Book a consultation", "/privacy": "Privacy policy",
  "/terms": "Terms and conditions", "/disclaimer": "Legal disclaimer",
}));
const published = {
  "practice-areas": { model: "practiceArea", where: { isActive: true }, select: { name: true, summary: true } },
  blog: { model: "article", where: { isPublished: true }, select: { title: true, excerpt: true } },
  lawyers: { model: "lawyerProfile", where: { isPublic: true, user: { isActive: true } },
    select: { user: { select: { firstName: true, lastName: true } }, bio: true } },
};
const escape = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

async function details(section, slug) {
  if (section === "cases") {
    const row = await prisma.siteContent.findUnique({
      where: { collection_id: { collection: "caseStudies", id: slug } },
    });
    return row?.value.deleted ? null : row?.value;
  }
  const { model, where, select } = published[section];
  return prisma[model].findFirst({ where: { ...where, slug }, select });
}

export function siteRoutes(directory) {
  const router = Router();
  const base = env.CLIENT_ORIGIN;
  router.get("/robots.txt", (_req, res) => res.type("text").send(
    "User-agent: *\nDisallow: /api/\nDisallow: /admin\nDisallow: /client\nDisallow: /lawyer/\nSitemap: " + base + "/sitemap.xml\n"
  ));
  router.get("/sitemap.xml", asyncHandler(async (_req, res) => {
    const sections = await Promise.all(Object.entries(published).map(async ([name, { model, where }]) => {
      const rows = await prisma[model].findMany({ where, select: { slug: true } });
      return rows.map(row => "/" + name + "/" + encodeURIComponent(row.slug));
    }));
    const studies = await prisma.siteContent.findMany({ where: { collection: "caseStudies" } });
    const paths = [...pages.keys(), ...sections.flat(), ...studies.filter(r => !r.value.deleted)
      .map(r => "/cases/" + encodeURIComponent(r.id))];
    res.type("xml").send('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      paths.map(path => "<url><loc>" + escape(base + path) + "</loc></url>").join("") + "</urlset>");
  }));

  router.get("*", asyncHandler(async (req, res, next) => {
    const path = req.path;
    if (path.includes(".")) return next();
    const match = /^\/(practice-areas|lawyers|blog|cases)\/([a-z0-9-]+)$/.exec(path);
    const row = match && await details(match[1], match[2]);
    const title = pages.get(path) || (row?.user ? row.user.firstName + " " + row.user.lastName : row?.name || row?.title);
    const privatePage = /^\/(admin|client|lawyer)(\/|$)|^\/(login|register|forgot-password|verify-email|reset-password|search)$/.test(path);
    if (!title && !privatePage) res.status(404);
    const heading = escape((title || (privatePage ? "Portal" : "Page not found")) + " | JusticeLaw");
    const description = escape((row?.summary || row?.excerpt || row?.bio ||
      "Explore JusticeLaw services, meet the team and request a consultation.").slice(0, 180));
    const url = escape(base + path);
    const html = await readFile(join(directory, "index.html"), "utf8");
    res.set("Cache-Control", "no-cache").type("html").send(html
      .replace(/<title>.*?<\/title>/, () => "<title>" + heading + "</title>")
      .replace(/<meta (?:name="description"|property="og:[^"]+")[^>]*>/g, "")
      .replace("</head>", () => `
        <meta name="description" content="${description}">
        <meta property="og:title" content="${heading}">
        <meta property="og:description" content="${description}">
        <meta property="og:type" content="${match?.[1] === "blog" ? "article" : "website"}">
        <meta property="og:image" content="${escape(base)}/og-image.svg">
        ${title ? `<link rel="canonical" href="${url}"><meta property="og:url" content="${url}">` : '<meta name="robots" content="noindex">'}
      </head>`));
  }));
  return router;
}
