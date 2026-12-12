import { createConnection } from "node:net";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";

// ClamAV zINSTREAM on loopback. Only a complete clean verdict can release bytes.
export function scanPdf(bytes, port = env.CLAMD_PORT) {
  if (!port || !bytes?.length) return Promise.resolve("QUARANTINED");
  return new Promise(resolve => {
    const socket = createConnection({ host: "127.0.0.1", port });
    let reply = "";
    const finish = verdict => {
      clearTimeout(timeout);
      socket.destroy();
      resolve(verdict);
    };
    const timeout = setTimeout(() => finish("QUARANTINED"), 8000);
    socket.on("error", () => finish("QUARANTINED"));
    socket.on("close", () => finish("QUARANTINED"));
    socket.on("connect", () => {
      socket.write("zINSTREAM\0");
      for (let i = 0; i < bytes.length; i += 65536) {
        const chunk = bytes.subarray(i, i + 65536);
        const size = Buffer.alloc(4);
        size.writeUInt32BE(chunk.length);
        socket.write(size);
        socket.write(chunk);
      }
      socket.write(Buffer.alloc(4));
    });
    socket.on("data", data => {
      reply += data.toString("latin1");
      if (reply.length > 2048) return finish("QUARANTINED");
      if (!reply.includes("\0")) return;
      finish(reply === "stream: OK\0" ? "CLEAN" :
        /^stream: [^\0]+ FOUND\0$/.test(reply) ? "BLOCKED" : "QUARANTINED");
    });
  });
}

export async function scanDocument(id) {
  const claim = await prisma.document.updateMany({
    where: { id, deletedAt: null, scanState: "QUARANTINED", scanAfter: { lte: new Date() } },
    data: { scanAfter: new Date(Date.now() + 60000) },
  });
  if (!claim.count) return;
  const file = await prisma.document.findUnique({ where: { id }, select: { content: true } });
  const scanState = await scanPdf(file?.content);
  if (scanState === "QUARANTINED") return;
  await prisma.$transaction(async tx => {
    const changed = await tx.document.updateMany({
      where: { id, deletedAt: null, scanState: "QUARANTINED" },
      data: { scanState, scannedAt: new Date() },
    });
    if (!changed.count) return;
    await tx.auditLog.create({ data: { entityType: "Document", entityId: id, action: "scan." + scanState } });
    if (scanState !== "CLEAN") return;
    const row = await tx.document.findUnique({ where: { id }, select: {
      uploadedById: true, case: { select: { clientId: true, lawyer: { select: { userId: true } } } },
    } });
    for (const userId of [row.case.clientId, row.case.lawyer?.userId]) {
      if (userId && userId !== row.uploadedById) await tx.notification.create({
        data: { userId, title: "New document", body: "A file is available in Documents." },
      });
    }
  });
}

export async function retryScans() {
  if (!env.CLAMD_PORT) return;
  const rows = await prisma.document.findMany({
    where: { scanState: "QUARANTINED", scanAfter: { lte: new Date() }, deletedAt: null, content: { not: null } },
    orderBy: { scanAfter: "asc" }, select: { id: true }, take: 10,
  });
  for (const row of rows) await scanDocument(row.id);
}
