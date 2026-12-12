import { randomBytes } from "node:crypto";
import { prisma } from "../config/prisma.js";

// Events generated outside a mutation transaction are retried with the same ID.
const pending = new Map();
let failures = 0;
let dropped = 0;
export const auditHealth = () => ({ pending: pending.size, failures, dropped });

async function persist(data) {
  try {
    await prisma.auditLog.create({ data });
    pending.delete(data.id);
  } catch (error) {
    if (error.code === "P2002") return pending.delete(data.id);
    failures++;
    if (pending.size < 1000 || pending.has(data.id)) pending.set(data.id, data);
    else dropped++;
    console.error("Audit persistence failure", data.action, error.code || error.name);
  }
}
export async function retryAudit() {
  for (const event of [...pending.values()].slice(0, 50)) await persist(event);
}
export const audit = (actorId, action, entityType, entityId, metadata, ip) =>
  persist({ id: randomBytes(16).toString("hex"), actorId, action, entityType, entityId, metadata: metadata ?? undefined, ip });
