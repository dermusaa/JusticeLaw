import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { asyncHandler, HttpError } from "../utils/asyncHandler.js";
import { caseInclude, userSelect, lawyerSelect } from "./managementRoutes.js";
import { env } from "../config/env.js";
import { auditHealth } from "../services/auditService.js";

const person = { firstName: true, lastName: true };
const fields = {
  users: ["user", ["firstName","lastName","email"], { select: { ...userSelect, role: true, createdAt: true, emailVerifiedAt: true } }, "role"],
  clients: ["user", ["firstName","lastName","email","phone"], { select: userSelect }],
  lawyers: ["lawyerProfile", ["user.firstName","user.lastName","user.email","title","bio"], { select: lawyerSelect }],
  cases: ["case", ["title","reference","client.firstName","client.lastName","lawyer.user.firstName","lawyer.user.lastName","practiceArea.name"], { include: caseInclude }, "status"],
  appointments: ["appointment", ["client.firstName","client.lastName","lawyer.user.firstName","lawyer.user.lastName","practiceArea.name"],
    { include: { client: { select: person }, lawyer: { select: { user: { select: person } } }, practiceArea: { select: { name: true } } } }, "status"],
  posts: ["article", ["title","category","excerpt","body"], {}, "category"],
  practiceAreas: ["practiceArea", ["name","summary","description"], {}],
  consultations: ["consultationRequest", ["name","email","message","practiceArea","phone"], {}, "status"],
  inbox: ["contactRequest", ["name","email","message","subject"], {}, "status"],
  audit: ["auditLog", ["action","entityType","actor.email","entityId"], { select: {
    id: true, action: true, entityType: true, entityId: true, createdAt: true, actor: { select: { email: true } },
  } }],
  mail: ["mailJob", ["state"], { select: { id: true, state: true, attempts: true, createdAt: true, dueAt: true } }, "state"],
};
const aliases = {
  name: "firstName", short: "summary", client: "client.lastName", lawyer: "lawyer.user.lastName",
  lawyerName: "lawyer.user.lastName", area: "practiceArea.name", date: "createdAt",
};
const nested = (path, value) => path.split(".").reduceRight((child, key) => ({ [key]: child }), value);

const router = Router();
router.get("/security", asyncHandler(async (_req, res) => {
  const since = new Date(Date.now() - 86400000);
  const [events, mail, files, unenrolled] = await Promise.all([
    prisma.auditLog.groupBy({ by: ["action"], where: { createdAt: { gte: since },
      action: { in: ["auth.login_failed", "factor.failed", "factor.recovery_used", "factor.rotated", "document.delete"] } }, _count: true }),
    prisma.mailJob.groupBy({ by: ["state"], _count: true }),
    prisma.document.groupBy({ by: ["scanState"], where: { deletedAt: null }, _count: true }),
    prisma.user.count({ where: { role: "ADMIN", isActive: true, adminFactor: null } }),
  ]);
  res.json({ events, mail, files, unenrolled, scannerConfigured: Boolean(env.CLAMD_PORT), audit: auditHealth() });
}));

router.get("/records/:collection", asyncHandler(async ({ params, query }, res) => {
  const key = params.collection;
  if (!Object.hasOwn(fields, key)) throw new HttpError(404, "Unknown records.");
  const args = z.object({
    page: z.coerce.number().int().min(1).max(1000000).default(1),
    size: z.coerce.number().int().min(1).max(100).default(20),
    q: z.string().trim().max(200).default(""), filter: z.string().max(150).default(""),
    sort: z.string().max(50).default(""), direction: z.enum(["asc","desc"]).default("desc"),
  }).safeParse(query);
  if (!args.success) throw new HttpError(400, "Invalid record query.");
  const { q, filter, page, size, sort, direction } = args.data;
  const [model, searchable, projection, filterKey] = fields[key];
  const where = key === "clients" ? { role: "CLIENT" } : {};
  if (filter && filterKey) where[filterKey] = filter;
  if (q) where.AND = q.split(/\s+/).slice(0, 10).map(word => ({
    OR: searchable.map(path => nested(path, { contains: word, mode: "insensitive" })),
  }));
  const defaults = { lawyers: "title", practiceAreas: "sortOrder", appointments: "startsAt" };
  const candidate = searchable.includes(sort) ? sort : key === "lawyers" && sort === "name" ? "user.firstName"
    : key === "appointments" && sort === "name" ? "client.firstName"
    : key === "consultations" && sort === "area" ? "practiceArea" : aliases[sort];
  const column = searchable.includes(candidate) || (filterKey && sort === filterKey)
    ? (sort === filterKey ? filterKey : candidate) : defaults[key] || "createdAt";
  try {
    const [total, rows] = await prisma.$transaction([
      prisma[model].count({ where }),
      prisma[model].findMany({ where, ...projection, skip: (page - 1) * size, take: size,
        orderBy: [nested(column, direction), { id: direction }] }),
    ], { isolationLevel: "RepeatableRead" });
    res.json({ rows, total, page, size });
  } catch (error) {
    if (error.name === "PrismaClientValidationError") throw new HttpError(400, "Invalid record filter.");
    throw error;
  }
}));
export default router;
