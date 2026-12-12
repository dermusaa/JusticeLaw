import { Router, raw } from "express";
import { randomUUID } from "node:crypto";
import rateLimit from "express-rate-limit";
import { prisma } from "../config/prisma.js";
import { requireRole } from "../middleware/auth.js";
import { env } from "../config/env.js";
import { scanDocument } from "../services/scanService.js";
import { idParam } from "../validators/authValidators.js";
import { asyncHandler, HttpError } from "../utils/asyncHandler.js";

const router = Router();
router.use(requireRole("CLIENT", "LAWYER", "ADMIN"));
const scope = user => user.role === "ADMIN" ? {} :
  user.role === "CLIENT" ? { clientId: user.id } : { lawyer: { userId: user.id } };

const metadata = { caseId: true, previousId: true, version: true, scanState: true, deletedAt: true, retainUntil: true, held: true, id: true, originalName: true, sizeBytes: true, createdAt: true,
  case: { select: { title: true } } };

router.get("/", asyncHandler(async ({ user }, res) => {
  res.json(await prisma.document.findMany({
    where: { case: scope(user), ...(user.role === "ADMIN" ? {} : { deletedAt: null }) }, select: metadata, orderBy: { createdAt: "desc" },
  }));
}));

router.post("/:id", idParam, rateLimit({ windowMs: 3600000, limit: 20 }),
  raw({ type: "application/pdf", limit: "2mb", inflate: false }),
  asyncHandler(async ({ user, params, query, body }, res) => {
    if (typeof query.name !== "string" || !/^[\p{L}\p{N} _()-]{1,120}\.pdf$/iu.test(query.name) ||
        !Buffer.isBuffer(body) || !body.subarray(0, 5).equals(Buffer.from("%PDF-")) ||
        !body.subarray(-1024).toString("latin1").trimEnd().endsWith("%%EOF")) {
      throw new HttpError(400, "Choose a PDF with a simple filename ending in .pdf.");
    }
    const result = await prisma.$transaction(async tx => {
      const record = await tx.case.findFirst({
        where: { id: params.id, ...scope(user) },
        select: { clientId: true, lawyer: { select: { userId: true } } },
      });
      if (!record) throw new HttpError(404, "Case not found.");
      let previous;
      if (query.previous !== undefined) {
        if (typeof query.previous !== "string") throw new HttpError(400, "Invalid version.");
        previous = await tx.document.findFirst({
          where: { id: query.previous, caseId: params.id, deletedAt: null, next: null },
          select: { id: true, version: true },
        });
        if (!previous) throw new HttpError(409, "Select the most recent version for this case.");
      }
      const days = env.DOCUMENT_RETENTION_DAYS;
      const file = await tx.document.create({
        data: { caseId: params.id, uploadedById: user.id, originalName: query.name,
          previousId: previous?.id, version: (previous?.version || 0) + 1,
          retainUntil: days === undefined ? null : new Date(Date.now() + days * 86400000),
          scanAfter: new Date(), storageKey: randomUUID(), mimeType: "application/pdf", sizeBytes: body.length, content: body },
        select: metadata,
      });
      await tx.auditLog.create({ data: { actorId: user.id, entityId: file.id, entityType: "Document", action: "document.upload" } });
      return file;
    }, { isolationLevel: "Serializable" }).catch(error => {
      if (error.code === "P2002") throw new HttpError(409, "Version already exists.");
      throw error;
    });
    await scanDocument(result.id).catch(() => console.error("File remains quarantined."));
    const row = await prisma.document.findUnique({ where: { id: result.id }, select: metadata });
    res.status(201).json(row);
  }));

router.patch("/:id", requireRole("ADMIN"), idParam, asyncHandler(async ({ params, user, body }, res) => {
  const action = body?.action;
  if (!["hold", "release", "restore", "delete"].includes(action)) throw new HttpError(400, "Invalid action.");
  const row = await prisma.$transaction(async tx => {
    const file = await tx.document.findUnique({ where: { id: params.id }, select: metadata });
    if (!file) throw new HttpError(404, "File unavailable.");
    let data;
    if (action === "delete") {
      const days = env.DOCUMENT_RETENTION_DAYS;
      if (file.held || file.deletedAt || days === undefined || !file.retainUntil ||
          file.retainUntil > new Date() || +file.createdAt + days * 86400000 > Date.now())
        throw new HttpError(409, "Deletion disabled by hold or retention settings.");
      data = { deletedAt: new Date() };
    } else if (action === "restore") {
      data = { deletedAt: null };
    } else data = { held: action === "hold" };
    const updated = await tx.document.update({ where: { id: file.id }, data, select: metadata });
    await tx.auditLog.create({ data: { actorId: user.id, entityType: "Document", entityId: file.id, action: "document." + action } });
    return updated;
  }, { isolationLevel: "Serializable" });
  res.json(row);
}));

router.get("/:id", idParam, asyncHandler(async ({ user, params }, res) => {
  const file = await prisma.document.findFirst({
    where: { id: params.id, case: scope(user), deletedAt: null, scanState: "CLEAN" }, select: { originalName: true, content: true },
  });
  if (!file?.content) throw new HttpError(404, "Document unavailable.");
  await prisma.auditLog.create({ data: { actorId: user.id, entityId: params.id, entityType: "Document", action: "document.download" } });
  res.attachment(file.originalName).type("application/octet-stream").send(file.content);
}));

export default router;
