// Case access rules live here (object-level authorization) so every route reuses them.
import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/asyncHandler.js";
import { audit } from "./auditService.js";

// Pure function: can this user see/modify this case at all?
export function canAccessCase(user, c) {
  if (!user || !c) return false;
  if (user.role === "ADMIN") return true;
  if (user.role === "CLIENT") return c.clientId === user.id;
  if (user.role === "LAWYER") return c.lawyer?.userId === user.id;
  return false;
}
export const canWriteCase = (user, c) => user.role !== "CLIENT" && canAccessCase(user, c);

const summarySelect = {
  id: true, reference: true, title: true, status: true, createdAt: true, updatedAt: true,
  practiceArea: { select: { name: true } },
  client: { select: { firstName: true, lastName: true } },
  lawyer: { select: { title: true, user: { select: { firstName: true, lastName: true } } } },
};

export function listCasesFor(user) {
  const where = user.role === "CLIENT" ? { clientId: user.id } : user.role === "LAWYER" ? { lawyer: { userId: user.id } } : {};
  return prisma.case.findMany({ where, select: summarySelect, orderBy: { updatedAt: "desc" } });
}

function caseScope(user, id) {
  if (user.role === "ADMIN") return { id };
  if (user.role === "CLIENT") return { id, clientId: user.id };
  if (user.role === "LAWYER") return { id, lawyer: { userId: user.id } };
  throw new HttpError(403, "Access denied.");
}

export async function getCaseFor(user, id) {
  const isStaff = user.role !== "CLIENT";
  const full = await prisma.case.findUnique({
    where: caseScope(user, id),
    select: {
      ...summarySelect, summary: true,
      updates: { where: isStaff ? {} : { visibleToClient: true }, orderBy: { createdAt: "desc" }, select: { id: true, message: true, visibleToClient: true, createdAt: true, author: { select: { firstName: true, lastName: true } } } },
      // Internal notes are never selected for clients.
      ...(isStaff ? { notes: { orderBy: { createdAt: "desc" }, select: { id: true, body: true, createdAt: true, author: { select: { firstName: true, lastName: true } } } } } : {}),
    },
  });
  if (!full) throw new HttpError(404, "Case not found.");
  return full;
}

async function writeCase(user, id, work, notify = false) {
  if (user.role === "CLIENT") throw new HttpError(403, "Access denied.");
  return prisma.$transaction(async tx => {
    const record = await tx.case.findUnique({
      where: caseScope(user, id), select: { clientId: true },
    });
    if (!record) throw new HttpError(404, "Case not found.");
    const result = await work(tx);
    if (notify) await tx.notification.create({
      data: { userId: record.clientId, title: "Case updated", body: "Open My Cases to review changes." },
    });
    return result;
  }, { isolationLevel: "Serializable" });
}

export async function addUpdate(user, caseId, { message, visibleToClient }, ip) {
  const u = await writeCase(user, caseId, tx => tx.caseUpdate.create({ data: { caseId, authorId: user.id, message, visibleToClient } }), visibleToClient);
  await audit(user.id, "case.update_added", "Case", caseId, { updateId: u.id }, ip);
  return u;
}
export async function addNote(user, caseId, body, ip) {
  const n = await writeCase(user, caseId, tx => tx.caseNote.create({ data: { caseId, authorId: user.id, body } }));
  await audit(user.id, "case.note_added", "Case", caseId, { noteId: n.id }, ip);
  return n;
}
export async function setStatus(user, caseId, status, ip) {
  const c = await writeCase(user, caseId, tx => tx.case.update({ where: { id: caseId }, data: { status } }), true);
  await audit(user.id, "case.status_changed", "Case", caseId, { status }, ip);
  return c;
}
