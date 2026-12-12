import { messageHistory } from "../services/messageHistory.js";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { requireRole } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../utils/asyncHandler.js";
import { idParam, validate } from "../validators/authValidators.js";

const router = Router();
router.use(requireRole("CLIENT", "LAWYER"));
const scope = (user) => user.role === "CLIENT" ? { clientId: user.id } : { lawyer: { userId: user.id } };
const threadScope = user => ({
  ...scope(user), OR: [{ caseId: null }, { case: scope(user) }],
});
const person = { id: true, firstName: true, lastName: true };

router.get("/", asyncHandler(async ({ user }, res) => {
  const where = scope(user);
  const [cases, appointments, documents, conversations, notifications, consultations] = await Promise.all([
    prisma.case.findMany({
      where, orderBy: { updatedAt: "desc" },
      select: {
        id: true, title: true, summary: true, status: true, updatedAt: true, clientId: true,
        client: { select: { ...person, email: true, phone: true } },
        lawyer: { select: { id: true, user: { select: person } } },
        practiceArea: { select: { name: true } },
        updates: { where: user.role === "CLIENT" ? { visibleToClient: true } : {},
          orderBy: { createdAt: "desc" }, select: { id: true, message: true, createdAt: true } },
      },
    }),
    prisma.appointment.findMany({
      where, orderBy: { startsAt: "desc" },
      select: { id: true, startsAt: true, status: true, client: { select: person }, practiceArea: { select: { name: true } } },
    }),
    prisma.document.findMany({
      where: { case: where, deletedAt: null }, orderBy: { createdAt: "desc" },
      select: { id: true, originalName: true, sizeBytes: true, createdAt: true },
    }),
    prisma.conversation.findMany({
      where: threadScope(user), orderBy: { createdAt: "desc" },
      select: { id: true, client: { select: person }, lawyer: { select: { user: { select: person } } },
        case: { select: { id: true, title: true } },
      },
    }),
    prisma.notification.findMany({
      where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100,
      select: { id: true, title: true, body: true, readAt: true, createdAt: true },
    }),
    user.role === "CLIENT" && user.emailVerifiedAt ? prisma.consultationRequest.findMany({
      where: { email: user.email },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, practiceArea: true, status: true, createdAt: true },
    }) : [],
  ]);
  res.json({ cases, appointments, documents, conversations, notifications, consultations });
}));

router.patch("/notifications/:id", idParam, asyncHandler(async ({ user, params }, res) => {
  const changed = await prisma.notification.updateMany({
    where: { id: params.id, userId: user.id }, data: { readAt: new Date() },
  });
  if (!changed.count) throw new HttpError(404, "Notification not found.");
  res.json({ ok: true });
}));

router.post("/cases/:id/conversation", idParam, asyncHandler(async ({ user, params }, res) => {
  const record = await prisma.case.findFirst({
    where: { id: params.id, ...scope(user) }, select: { clientId: true, lawyerId: true },
  });
  if (!record?.lawyerId) throw new HttpError(404, "Assigned case not found.");
  const key = { ...record, caseId: params.id };
  const thread = await prisma.conversation.upsert({
    where: { clientId_lawyerId_caseId: key }, create: key, update: {}, select: { id: true },
  });
  res.json(thread);
}));

router.get("/conversations/:id/messages", idParam, asyncHandler(async ({ params, query, user }, res) => {
  const where = { id: params.id, ...threadScope(user) };
  if (!await prisma.conversation.findFirst({ where, select: { id: true } }))
    throw new HttpError(404, "Conversation not found.");
  res.json(await messageHistory(prisma.message, { conversationId: params.id, conversation: where }, query));
}));

router.post("/conversations/:id/messages", idParam, validate(z.object({ body: z.string().trim().min(1).max(4000) })),
  asyncHandler(async (req, res) => {
    const conversation = await prisma.conversation.findFirst({
      where: { id: req.params.id, ...threadScope(req.user) }, select: { id: true, clientId: true, lawyer: { select: { userId: true } } },
    });
    if (!conversation) throw new HttpError(404, "Conversation not found.");
    const userId = req.user.role === "CLIENT" ? conversation.lawyer.userId : conversation.clientId;
    const [message] = await prisma.$transaction([prisma.message.create({
      data: { conversationId: conversation.id, senderId: req.user.id, body: req.body.body },
      select: { id: true, body: true, senderId: true, createdAt: true },
    }), prisma.notification.create({
      data: { userId, title: "New message", body: "Open Messages to read your conversation." },
    })]);
    res.status(201).json(message);
  }));

export default router;
