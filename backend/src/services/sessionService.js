// Server-side sessions. The cookie holds a random token; the DB stores only its hash.
// Absolute lifetime: 7 days. Inactivity timeout: 30 minutes (sliding, refreshed at most once per minute).
import { prisma } from "../config/prisma.js";
import { randomToken, sha256 } from "../utils/tokens.js";

const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
export const SESSION_TTL_MS = 7 * DAY;
export const IDLE_TIMEOUT_MS = 30 * MIN;
const TOUCH_EVERY_MS = MIN;

export async function createSession(userId, { ip, userAgent, factorVersion }) {
  const token = randomToken();
  await prisma.session.create({
    data: { id: sha256(token), userId, factorVersion, ip, userAgent: userAgent?.slice(0, 200), expiresAt: new Date(Date.now() + SESSION_TTL_MS), lastSeenAt: new Date() },
  });
  return token;
}

export async function getSessionUser(token) {
  if (!token || typeof token !== "string" || token.length > 128) return null;
  const id = sha256(token);
  const session = await prisma.session.findUnique({ where: { id }, include: { user: { include: { adminFactor: { select: { version: true } } } } } });
  const t = Date.now();
  const idle = session && t - new Date(session.lastSeenAt).getTime() > IDLE_TIMEOUT_MS;
  if (!session || session.expiresAt.getTime() < t || idle || !session.user.isActive ||
      (session.user.role === "ADMIN" && (!session.factorVersion || session.factorVersion !== session.user.adminFactor?.version))) {
    if (session) await prisma.session.delete({ where: { id } }).catch(() => {});
    return null;
  }
  if (t - new Date(session.lastSeenAt).getTime() > TOUCH_EVERY_MS) {
    await prisma.session.update({ where: { id }, data: { lastSeenAt: new Date(t) } }).catch(() => {});
  }
  const { passwordHash, adminFactor, ...user } = session.user;
  return { user, sessionId: id };
}

export const destroySession = (token) => prisma.session.deleteMany({ where: { id: sha256(String(token)) } });
export const destroyAllSessions = (userId) => prisma.session.deleteMany({ where: { userId } });

// Housekeeping: remove expired/idle sessions and expired or used one-time tokens.
export async function purgeExpired() {
  const t = new Date();
  const idleBefore = new Date(t.getTime() - IDLE_TIMEOUT_MS);
  const [s, r, v] = await Promise.all([
    prisma.session.deleteMany({ where: { OR: [{ expiresAt: { lt: t } }, { lastSeenAt: { lt: idleBefore } }] } }),
    prisma.passwordResetToken.deleteMany({ where: { OR: [{ expiresAt: { lt: t } }, { usedAt: { not: null } }] } }),
    prisma.verificationToken.deleteMany({ where: { OR: [{ expiresAt: { lt: t } }, { usedAt: { not: null } }] } }),
  ]);
  return { sessions: s.count, resetTokens: r.count, verificationTokens: v.count };
}
