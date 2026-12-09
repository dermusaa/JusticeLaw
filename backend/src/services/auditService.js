import { prisma } from "../config/prisma.js";

// Never let a logging failure break the request.
export const audit = (actorId, action, entityType, entityId, metadata, ip) =>
  prisma.auditLog.create({ data: { actorId, action, entityType, entityId, metadata, ip } }).catch((e) => console.error("Audit log write failed", e.code || e.name));
