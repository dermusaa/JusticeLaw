import { AppointmentStatus, Prisma } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { audit } from "../services/auditService.js";
import { asyncHandler, HttpError } from "../utils/asyncHandler.js";
import { idParam, validate } from "../validators/authValidators.js";

const participantId = z.string().min(1).max(200);
const appointmentSchema = z.object({
  clientId: participantId,
  lawyerId: participantId,
  practiceAreaId: participantId.nullable(),
  startsAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
  endsAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
  status: z.enum(AppointmentStatus),
}).refine(({ startsAt, endsAt }) => endsAt > startsAt, {
  path: ["endsAt"], message: "End time must be after start time.",
});
const name = { firstName: true, lastName: true };
const details = {
  client: { select: name },
  lawyer: { select: { user: { select: name } } },
  practiceArea: { select: { name: true } },
};
const scheduled = ["PENDING", "CONFIRMED"];

async function saveAppointment(input, id) {
  return prisma.$transaction(async (tx) => {
    const previous = id ? await tx.appointment.findUnique({ where: { id } }) : null;
    if (id && !previous) throw new HttpError(404, "Appointment not found.");
    const changedSlot = !previous || previous.clientId !== input.clientId ||
      previous.lawyerId !== input.lawyerId || +previous.startsAt !== +input.startsAt || +previous.endsAt !== +input.endsAt;
    if (scheduled.includes(input.status)) {
      if ((changedSlot || !scheduled.includes(previous.status)) && input.startsAt <= new Date())
        throw new HttpError(400, "Choose a start time in the future.");
      const overlap = await tx.appointment.findFirst({
        where: {
          id: id ? { not: id } : undefined,
          status: { in: scheduled },
          startsAt: { lt: input.endsAt },
          endsAt: { gt: input.startsAt },
          OR: [{ lawyerId: input.lawyerId }, { clientId: input.clientId }],
        },
        select: { id: true },
      });
      if (overlap) throw new HttpError(409, "The lawyer or client already has an appointment at that time.");
    }
    const [client, lawyer, area] = await Promise.all([
      tx.user.findFirst({ where: { id: input.clientId, role: "CLIENT" }, select: { isActive: true } }),
      tx.lawyerProfile.findUnique({ where: { id: input.lawyerId }, select: { user: { select: { id: true, isActive: true } } } }),
      input.practiceAreaId && tx.practiceArea.findUnique({ where: { id: input.practiceAreaId }, select: { id: true } }),
    ]);
    if (!client || (!client.isActive && input.clientId !== previous?.clientId))
      throw new HttpError(400, "Choose an active client.");
    if (!lawyer || (!lawyer.user.isActive && input.lawyerId !== previous?.lawyerId))
      throw new HttpError(400, "Choose an active lawyer.");
    if (input.practiceAreaId && !area) throw new HttpError(400, "Choose an existing practice area.");
    if (previous?.caseId && (previous.clientId !== input.clientId || previous.lawyerId !== input.lawyerId))
      throw new HttpError(400, "The participants of a case-linked appointment cannot be reassigned.");

    const row = id
      ? await tx.appointment.update({ where: { id }, data: input, include: details })
      : await tx.appointment.create({ data: input, include: details });
    if (changedSlot || input.status !== previous.status) {
      await tx.notification.createMany({
        data: [input.clientId, lawyer.user.id].map((userId) => ({
          userId, title: "Appointment updated", body: "Open your portal to view the appointment details.",
        })),
      });
    }
    return row;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

const router = Router();
router.get("/appointments", asyncHandler(async (_req, res) => {
  res.json(await prisma.appointment.findMany({ orderBy: { startsAt: "desc" }, include: details, take: 200 }));
}));
const write = (status) => asyncHandler(async (req, res) => {
  const row = await saveAppointment(req.body, req.params.id).catch((error) => {
    if (error.code === "P2034") throw new HttpError(409, "Another appointment changed. Refresh and try again.");
    throw error;
  });
  await audit(req.user.id, status === 201 ? "appointment.created" : "appointment.updated", "Appointment", row.id, null, req.ip);
  res.status(status).json(row);
});
router.post("/appointments", validate(appointmentSchema), write(201));
router.patch("/appointments/:id", idParam, validate(appointmentSchema), write(200));
export default router;
