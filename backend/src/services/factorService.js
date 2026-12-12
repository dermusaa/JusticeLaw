import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { prisma } from "../config/prisma.js";
import { open, seal } from "../utils/seal.js";
import { safeEqual, sha256 } from "../utils/tokens.js";
import { HttpError } from "../utils/asyncHandler.js";

export function base32(bytes) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...bytes].map(n => n.toString(2).padStart(8, "0")).join("");
  return bits.match(/.{1,5}/g).map(chunk => alphabet[parseInt(chunk.padEnd(5, "0"), 2)]).join("");
}

export function totp(seed, step = Math.floor(Date.now() / 30000)) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = createHmac("sha1", seed).update(counter).digest();
  const value = digest.readUInt32BE(digest[19] & 15) & 0x7fffffff;
  return String(value % 1000000).padStart(6, "0");
}

// Operator-only. No HTTP endpoint can replace the factor.
export async function provision(userId, rotate = false) {
  const seed = randomBytes(20);
  const version = randomUUID();
  const codes = Array.from({ length: 10 }, () => randomBytes(16).toString("hex"));
  const data = { version, encryptedSeed: seal(seed.toString("hex"), "totp:" + userId),
    lastStep: -1, recoveryHashes: codes.map(sha256), enrolledAt: new Date() };
  await prisma.$transaction(async tx => {
    await tx.user.findFirstOrThrow({ where: { id: userId, role: "ADMIN", isActive: true } });
    if (rotate) await tx.adminFactor.update({ where: { userId }, data });
    else await tx.adminFactor.create({ data: { ...data, userId } });
    await tx.session.deleteMany({ where: { userId } });
    await tx.passwordResetToken.deleteMany({ where: { userId, usedAt: null } });
    await tx.auditLog.create({ data: { action: rotate ? "factor.rotated" : "factor.enrolled", entityType: "User", entityId: userId } });
  });
  return { seed, codes };
}

export async function verifyFactor(userId, code = "") {
  const factor = await prisma.adminFactor.findUnique({ where: { userId } });
  const reject = () => { throw new HttpError(401, "Administrator authenticator or recovery code required."); };
  if (!factor) reject();
  const { version, recoveryHashes } = factor;
  const where = { userId, version };
  const recovery = code.length === 32;
  let data;
  if (recovery) {
    const hash = sha256(code.toLowerCase());
    if (!recoveryHashes.some(value => safeEqual(value, hash))) reject();
    where.recoveryHashes = { equals: recoveryHashes };
    data = { recoveryHashes: recoveryHashes.filter(value => value !== hash) };
  } else {
    const seed = Buffer.from(open(factor.encryptedSeed, "totp:" + userId), "hex");
    const now = Math.floor(Date.now() / 30000);
    const step = [now, now - 1, now + 1].find(t => safeEqual(totp(seed, t), code));
    if (!step) reject();
    where.lastStep = { lt: step };
    data = { lastStep: step };
  }
  await prisma.$transaction(async tx => {
    const updated = await tx.adminFactor.updateMany({ where, data });
    if (!updated.count) reject();
    if (recovery) await tx.session.deleteMany({ where: { userId } });
    await tx.auditLog.create({ data: { actorId: userId, entityType: "User", entityId: userId,
      action: recovery ? "factor.recovery_used" : "factor.verified" } });
  });
  return version;
}
