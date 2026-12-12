import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/asyncHandler.js";
import { audit } from "./auditService.js";

export async function stats() {
  const now = new Date();
  const months = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + i, 1)));
  const labels = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" });
  const [
    clients,
    lawyers,
    activeCases,
    newContacts,
    consultations,
    recentConsultations,
    publishedPosts,
    caseCounts,
  ] = await Promise.all([
    prisma.user.count({
      where: { role: "CLIENT", isActive: true },
    }),
    prisma.user.count({
      where: { role: "LAWYER", isActive: true },
    }),
    prisma.case.count({
      where: {
        status: { in: ["INTAKE", "EVALUATION", "ACTIVE"] },
      },
    }),
    prisma.contactRequest.count({
      where: { status: "NEW" },
    }),
    prisma.consultationRequest.count(),
    prisma.consultationRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        name: true,
        practiceArea: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.article.count({ where: { isPublished: true } }),
    Promise.all(months.slice(0, -1).map((start, i) =>
      prisma.case.count({ where: { createdAt: { gte: start, lt: months[i + 1] } } }))),
  ]);

  return {
    clients,
    lawyers,
    activeCases,
    newContacts,
    consultations,
    recentConsultations,
    publishedPosts,
    caseHistory: { months: months.slice(0, -1).map((month) => labels.format(month)), values: caseCounts },
  };
}

export const listUsers = () =>
  prisma.user.findMany({
    select: {
      id: true,
      email: true,
      role: true,
      firstName: true,
      lastName: true,
      isActive: true,
      emailVerifiedAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

export async function setUserActive(adminId, id, isActive, ip) {
  if (id === adminId)
    throw new HttpError(400, "You cannot deactivate your own account.");
  if (!isActive) {
    const target = await prisma.user.findUnique({
      where: { id },
      select: { role: true },
    });
    if (!target) throw new HttpError(404, "User not found.");
    // Never leave the system without an active administrator.
    if (
      target.role === "ADMIN" &&
      (await prisma.user.count({
        where: { role: "ADMIN", isActive: true, NOT: { id } },
      })) < 1
    ) {
      throw new HttpError(
        400,
        "At least one active administrator is required.",
      );
    }
  }
  const [u] = await prisma.$transaction([
    prisma.user.update({ where: { id }, data: { isActive }, select: { id: true, isActive: true } }),
    ...(!isActive ? [
      prisma.session.deleteMany({ where: { userId: id } }),
      prisma.passwordResetToken.deleteMany({ where: { userId: id, usedAt: null } }),
    ] : []),
  ], { isolationLevel: "Serializable" }).catch(error => {
    if (error.code === "P2025") throw new HttpError(404, "User not found.");
    throw error;
  });
  await audit(
    adminId,
    isActive ? "user.activated" : "user.deactivated",
    "User",
    id,
    null,
    ip,
  );
  return u;
}

export const listContactRequests = () =>
  prisma.contactRequest.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
export async function setContactStatus(adminId, id, status, ip) {
  const r = await prisma.contactRequest
    .update({ where: { id }, data: { status } })
    .catch(() => null);
  if (!r) throw new HttpError(404, "Request not found.");
  await audit(
    adminId,
    "contact.status_changed",
    "ContactRequest",
    id,
    { status },
    ip,
  );
  return r;
}
export const listConsultations = () =>
  prisma.consultationRequest.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
  });
export async function setConsultationStatus(adminId, id, status, ip) {
  const r = await prisma.consultationRequest
    .update({ where: { id }, data: { status } })
    .catch((error) => {
      if (error.code === "P2025") throw new HttpError(404, "Request not found.");
      throw error;
    });
  await audit(
    adminId,
    "consultation.status_changed",
    "ConsultationRequest",
    id,
    { status },
    ip,
  );
  return r;
}
export const listAuditLogs = () =>
  prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { actor: { select: { email: true } } },
  });
