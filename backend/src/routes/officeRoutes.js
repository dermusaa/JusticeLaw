import { messageHistory } from "../services/messageHistory.js";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { requireRole } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../utils/asyncHandler.js";
import { idParam, validate } from "../validators/authValidators.js";

const router = Router();
const roles = ["CLIENT", "LAWYER"];
const select = { id: true, body: true, createdAt: true, senderId: true };
router.use(requireRole("ADMIN", ...roles));

router.get("/", requireRole("ADMIN"), asyncHandler(async (_req, res) => {
  const participants = await prisma.user.findMany({
    where: { role: { in: roles }, isActive: true },
    select: { id: true, firstName: true, lastName: true, email: true,
      officeThread: { take: 1, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { createdAt: true, senderId: true } } },
    orderBy: { lastName: "asc" },
  });
  res.json(participants.sort((a, b) =>
    Number(b.officeThread[0]?.createdAt || 0) - Number(a.officeThread[0]?.createdAt || 0)));
}));

router.all("/:id", idParam, asyncHandler(async (req, _res, next) => {
  const id = req.params.id;
  if (req.user.role === "ADMIN") {
    const participant = await prisma.user.findFirst({
      where: { id, role: { in: roles }, isActive: true }, select: { id: true },
    });
    if (!participant) throw new HttpError(404, "Participant unavailable.");
  } else if (id !== req.user.id) throw new HttpError(404, "Conversation unavailable.");
  next();
}));

router.get("/:id", asyncHandler(async ({ params, query }, res) => {
  res.json(await messageHistory(prisma.officeMessage, { participantId: params.id }, query));
}));

router.post("/:id", validate(z.object({ body: z.string().trim().min(1).max(4000) })),
  asyncHandler(async ({ user, params, body }, res) => {
    const message = await prisma.$transaction(async tx => {
      const row = await tx.officeMessage.create({
        data: { participantId: params.id, senderId: user.id, body: body.body }, select,
      });
      if (user.role === "ADMIN") await tx.notification.create({
        data: { userId: params.id, title: "Office message", body: "Open Messages to read the office reply." },
      });
      await tx.auditLog.create({ data: {
        actorId: user.id, entityId: row.id, entityType: "OfficeMessage", action: "office.sent",
      } });
      return row;
    });
    res.status(201).json(message);
  }));

export default router;
