import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { audit } from "../services/auditService.js";
import { hashPassword } from "../services/passwordService.js";
import { requestVerification } from "../services/authService.js";
import { asyncHandler, HttpError } from "../utils/asyncHandler.js";
import { validate, idParam } from "../validators/authValidators.js";

const short = z.string().trim().min(1).max(200);
const text = z.string().trim().max(20000);
const optional = z.string().trim().max(200);
const email = z.string().trim().toLowerCase().email().max(200);
const password = z.string().min(12).max(128);
const name = { firstName: short, lastName: short, email, phone: optional };
const userSelect = { id: true, firstName: true, lastName: true, email: true, phone: true, isActive: true };
const lawyerSelect = {
  id: true, slug: true, title: true, bio: true, yearsExperience: true, isPublic: true,
  user: { select: userSelect },
  practiceAreas: { select: { id: true, name: true } },
};
const caseInclude = {
  client: { select: userSelect },
  lawyer: { select: { id: true, user: { select: { id: true, firstName: true, lastName: true } } } },
  practiceArea: { select: { id: true, name: true } },
};
const slug = (s) => `${s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "entry"}-${randomUUID().slice(0, 8)}`;
const caseSchema = z.object({
  title: short, summary: text, clientId: short, lawyerId: short.nullable(), practiceAreaId: short,
  status: z.enum(["INTAKE", "EVALUATION", "ACTIVE", "ON_HOLD", "CLOSED"]),
  createdAt: z.iso.date(),
});
async function caseData(input, existing, tx) {
  const [client, lawyer, area] = await Promise.all([
    tx.user.findFirst({ where: { id: input.clientId, role: "CLIENT" }, select: { isActive: true } }),
    input.lawyerId && tx.lawyerProfile.findUnique({ where: { id: input.lawyerId }, select: { user: { select: { isActive: true } } } }),
    tx.practiceArea.findUnique({ where: { id: input.practiceAreaId }, select: { id: true } }),
  ]);
  if (existing && existing.clientId !== input.clientId) throw new HttpError(409, "Case ownership cannot be transferred. Create a separate case for this client.");
  if (!client || (!client.isActive && input.clientId !== existing?.clientId))
    throw new HttpError(400, "Choose an active client.");
  if (input.lawyerId && (!lawyer || (!lawyer.user.isActive && input.lawyerId !== existing?.lawyerId)))
    throw new HttpError(400, "Choose an active lawyer.");
  if (!area) throw new HttpError(400, "Choose a practice area.");
  return { ...input, createdAt: new Date(input.createdAt) };
}

const lawyerSchema = z.object({
  ...name, title: short, bio: text, yearsExperience: z.number().int().min(0).max(100),
  practiceAreaIds: z.array(short).max(50), isPublic: z.boolean(),
});
function lawyerData({ title, bio, yearsExperience, practiceAreaIds, isPublic, ...user }) {
  return {
    user,
    profile: { title, bio, yearsExperience, isPublic, practiceAreas: { connect: practiceAreaIds.map((id) => ({ id })) } },
  };
}
const articleSchema = z.object({
  title: short, category: short, excerpt: text, body: text.min(1),
  isPublished: z.boolean(), publishedAt: z.iso.date().nullable(),
});
const articleData = ({ publishedAt, ...value }) => ({
  ...value, publishedAt: publishedAt ? new Date(publishedAt) : value.isPublished ? new Date() : null,
});
const areaSchema = z.object({
  name: short, summary: short, description: text,
  icon: z.enum(["gavel", "family", "briefcase", "building", "scales", "scale", "user"]),
});
const router = Router();

function register(path, { schema, createSchema = schema, list, create, update, remove, record = idParam }) {
  router.get(`/${path}`, asyncHandler(async (_req, res) => res.json(await list())));
  const mutation = (action, work, code = 200) => asyncHandler(async (req, res) => {
    let row;
    try {
      row = await work(req.params.id, req.body);
    } catch (error) {
      if (error.code === "P2002") throw new HttpError(409, "A record with these details already exists.");
      if (error.code === "P2003") throw new HttpError(409, "This record is linked to other records.");
      if (error.code === "P2025") throw new HttpError(404, "Record or related record not found.");
      throw error;
    }
    await audit(req.user.id, `${path}.${action}`, path, req.params.id || row.id, null, req.ip);
    res.status(code).json(row);
  });
  if (create) router.post(`/${path}`, validate(createSchema), mutation("created", (_id, body) => create(body), 201));
  if (update) router.patch(`/${path}/:id`, record, validate(schema), mutation("updated", update));
  if (remove) router.delete(`/${path}/:id`, record, mutation("removed", remove));
}

router.post("/notifications", validate(z.object({ userId: short, title: short, body: text.min(1).max(2000) })),
  asyncHandler(async ({ body, user }, res) => {
    const result = await prisma.$transaction(async tx => {
      const recipient = await tx.user.findFirst({
        where: { id: body.userId, isActive: true, role: { in: ["CLIENT", "LAWYER"] } },
        select: { id: true },
      });
      if (!recipient) throw new HttpError(404, "Select an active portal account.");
      const notice = await tx.notification.create({ data: body, select: { id: true } });
      await tx.auditLog.create({ data: {
        actorId: user.id, entityType: "Notification", entityId: notice.id, action: "notification.sent",
      } });
      return notice;
    });
    res.status(201).json(result);
  }));

register("cases", {
  schema: caseSchema,
  list: () => prisma.case.findMany({ include: caseInclude, orderBy: { updatedAt: "desc" } }),
  create: value => saveCase(value),
  update: (id, value) => saveCase(value, id),
});

async function saveCase(value, id) {
  return prisma.$transaction(async tx => {
    const existing = id ? await tx.case.findUnique({ where: { id } }) : null;
    if (id && !existing) throw new HttpError(404, "Case not found.");
    const data = await caseData(value, existing, tx);
    const row = id
      ? await tx.case.update({ where: { id }, data, include: caseInclude })
      : await tx.case.create({ data: { ...data, reference: "JL-" + randomUUID() }, include: caseInclude });
    if (!existing || existing.status !== row.status || existing.lawyerId !== row.lawyerId) {
      const recipients = [row.clientId, row.lawyer?.user.id].filter(Boolean);
      await tx.notification.createMany({ data: recipients.map(userId => ({
        userId, title: "Case updated", body: "Open your portal to review your cases.",
      })) });
    }
    return row;
  }, { isolationLevel: "Serializable" });
}

const clientSchema = z.object(name);
register("clients", {
  schema: clientSchema,
  createSchema: clientSchema.extend({ password }),
  list: () => prisma.user.findMany({ where: { role: "CLIENT" }, select: userSelect, orderBy: { createdAt: "desc" } }),
  create: async ({ password, ...value }) => {
    const user = await prisma.user.create({
      data: { ...value, role: "CLIENT", passwordHash: await hashPassword(password) }, select: userSelect,
    });
    await requestVerification(user);
    return user;
  },
  update: (id, { email: _email, ...value }) => prisma.user.update({
    where: { id, role: "CLIENT" }, data: value, select: userSelect,
  }),
});
register("lawyers", {
  schema: lawyerSchema,
  createSchema: lawyerSchema.extend({ password }),
  list: () => prisma.lawyerProfile.findMany({ select: lawyerSelect }),
  create: async ({ password, ...value }) => {
    const { user, profile } = lawyerData(value);
    const row = await prisma.lawyerProfile.create({
      data: { ...profile, slug: slug(user.firstName + "-" + user.lastName),
        user: { create: { ...user, role: "LAWYER", passwordHash: await hashPassword(password) } } },
      select: lawyerSelect,
    });
    await requestVerification(row.user);
    return row;
  },
  update: (id, value) => {
    const { user, profile } = lawyerData(value);
    const { email: _email, ...account } = user;
    return prisma.lawyerProfile.update({
      where: { id },
      data: { ...profile, practiceAreas: { set: profile.practiceAreas.connect }, user: { update: account } },
      select: lawyerSelect,
    });
  },
});
register("posts", {
  schema: articleSchema,
  list: () => prisma.article.findMany({ orderBy: { createdAt: "desc" } }),
  create: (value) => prisma.article.create({ data: { ...articleData(value), slug: slug(value.title) } }),
  update: (id, value) => prisma.article.update({ where: { id }, data: articleData(value) }),
  remove: (id) => prisma.article.delete({ where: { id }, select: { id: true } }),
});
register("practiceAreas", {
  schema: areaSchema,
  list: () => prisma.practiceArea.findMany({ orderBy: { sortOrder: "asc" } }),
  create: (value) => prisma.practiceArea.create({ data: { ...value, slug: slug(value.name) } }),
  update: (id, value) => prisma.practiceArea.update({ where: { id }, data: value }),
  remove: (id) => prisma.practiceArea.update({ where: { id }, data: { isActive: false }, select: { id: true } }),
});

const siteSchemas = {
  pages: z.object({ title: short, body: text.min(1) }),
  settings: z.object({ name: short, heroTitle: short, heroText: text, email, phone: optional, address: optional }),
  caseStudies: z.object({
    title: short, category: short, art: z.enum(["gavel", "house", "handshake"]),
    summary: text.min(1), body: text, outcome: optional,
  }),
};
const listSite = async (collection) => (await prisma.siteContent.findMany({ where: { collection } }))
  .map(({ id, value }) => ({ ...value, id }));
export const publicSiteContent = asyncHandler(async (_req, res) => {
  const collections = Object.keys(siteSchemas);
  const rows = await Promise.all(collections.map(listSite));
  res.json(Object.fromEntries(collections.map((key, index) => [key, rows[index]])));
});
for (const [collection, schema] of Object.entries(siteSchemas)) {
  const write = (id, value) => prisma.siteContent.upsert({
    where: { collection_id: { collection, id } }, create: { collection, id, value }, update: { value },
  }).then((row) => ({ ...row.value, id: row.id }));
  const studies = collection === "caseStudies";
  register(collection, {
    record: (req, res, next) => /^[a-z0-9-]{1,220}$/.test(req.params.id) ? next() : res.sendStatus(404),
    schema, list: () => listSite(collection),
    create: studies ? (value) => write(slug(value.title), value) : undefined,
    update: (id, value) => {
      const ids = collection === "pages" ? ["about", "privacy", "terms", "disclaimer"] : ["site"];
      if (!studies && !ids.includes(id)) throw new HttpError(404, "Record not found.");
      return write(id, value);
    },
    remove: studies ? (id) => write(id, { deleted: true }) : undefined,
  });
}

export { userSelect, lawyerSelect, caseInclude };
export default router;
