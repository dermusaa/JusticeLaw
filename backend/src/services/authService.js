import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { HttpError } from "../utils/asyncHandler.js";
import { randomToken, sha256 } from "../utils/tokens.js";
import { hashPassword, verifyPassword, DUMMY_HASH } from "./passwordService.js";
import { sendMail } from "./mailService.js";
import { destroyAllSessions } from "./sessionService.js";
import { isLocked, recordFailure, recordSuccess } from "./loginThrottle.js";

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
export const RESET_TTL_MS = 15 * MIN;
const GENERIC_LOGIN_ERROR = "Invalid email or password.";
const publicUser = ({ passwordHash, ...u }) => u;
const accountLink = (route, token) => {
  const base = new URL(env.CLIENT_WEB_URL || env.CLIENT_ORIGIN);
  base.hash = `/${route}?token=${token}`;
  return base.href;
};

// Issuing a new token revokes every earlier unused token of the same kind for that user.
async function issueToken(model, userId, ttlMs) {
  const token = randomToken();
  await prisma[model].deleteMany({ where: { userId, usedAt: null } });
  await prisma[model].create({ data: { userId, tokenHash: sha256(token), expiresAt: new Date(Date.now() + ttlMs) } });
  return token;
}

export async function register({ email, password, firstName, lastName }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  // Retry verification only when the caller proves they know the pending account's password.
  if (existing) {
    if (existing.isActive && existing.role === "CLIENT" && !existing.emailVerifiedAt) {
      if (!(await verifyPassword(existing.passwordHash, password))) return;
      await requestVerification(existing);
    } else {
      await hashPassword(password);
    }
    return;
  }
  // Role is ALWAYS client for public registration.
  const user = await prisma.user.create({
    data: { email, passwordHash: await hashPassword(password), firstName, lastName, role: "CLIENT" },
  }).catch((error) => {
    if (error.code === "P2002") return null;
    throw error;
  });
  if (user) await requestVerification(user);
}

export async function requestVerification(user) {
  const token = await issueToken("verificationToken", user.id, 24 * HOUR);
  await sendMail({ to: user.email, subject: "Verify your JusticeLaw email", text: `Verify: ${accountLink("verify-email", token)}` });
}

export async function login(email, password) {
  // Locked accounts get the same generic error (no enumeration). Still hash to keep timing flat.
  if (isLocked(email)) { await verifyPassword(DUMMY_HASH, password); throw new HttpError(401, GENERIC_LOGIN_ERROR); }
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await verifyPassword(user?.passwordHash ?? DUMMY_HASH, password);
  if (!user || !ok || !user.isActive) { recordFailure(email); throw new HttpError(401, GENERIC_LOGIN_ERROR); }
  if (!user.emailVerifiedAt) throw new HttpError(403, "Please verify your email address before signing in.");
  recordSuccess(email);
  return publicUser(user);
}

export async function verifyEmail(token) {
  const rec = await prisma.verificationToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!rec || rec.usedAt || rec.expiresAt < new Date()) throw new HttpError(400, "This link is invalid or has expired.");
  await prisma.$transaction([
    prisma.verificationToken.update({ where: { id: rec.id, usedAt: null, expiresAt: { gte: new Date() } }, data: { usedAt: new Date() } }),
    prisma.user.update({ where: { id: rec.userId }, data: { emailVerifiedAt: new Date() } }),
  ]).catch((error) => {
    if (error.code === "P2025") throw new HttpError(400, "This link is invalid or has expired.");
    throw error;
  });
}

export async function requestPasswordReset(email) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive) return; // silent: no enumeration
  const token = await issueToken("passwordResetToken", user.id, RESET_TTL_MS);
  await sendMail({ to: email, subject: "Reset your JusticeLaw password", text: `This link expires in 15 minutes and works once. Reset: ${accountLink("reset-password", token)}` }, RESET_TTL_MS);
}

export async function resetPassword(token, newPassword) {
  const rec = await prisma.passwordResetToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!rec || rec.usedAt || rec.expiresAt < new Date()) throw new HttpError(400, "This link is invalid or has expired.");
  await prisma.$transaction([
    prisma.passwordResetToken.update({ where: { id: rec.id, usedAt: null, expiresAt: { gte: new Date() } }, data: { usedAt: new Date() } }),
    prisma.passwordResetToken.deleteMany({ where: { userId: rec.userId, usedAt: null } }),
    prisma.user.update({ where: { id: rec.userId }, data: { passwordHash: await hashPassword(newPassword) } }),
    prisma.session.deleteMany({ where: { userId: rec.userId } }),
  ]).catch((error) => {
    if (error.code === "P2025") throw new HttpError(400, "This link is invalid or has expired.");
    throw error;
  });
}

export async function changePassword(userId, current, next) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!(await verifyPassword(user.passwordHash, current))) throw new HttpError(400, "Current password is incorrect.");
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId, passwordHash: user.passwordHash }, data: { passwordHash: await hashPassword(next) } }),
    prisma.passwordResetToken.deleteMany({ where: { userId, usedAt: null } }),
    prisma.session.deleteMany({ where: { userId } }),
  ]).catch(error => {
    if (error.code === "P2025") throw new HttpError(409, "Account changed. Sign in again.");
    throw error;
  });
}

export const updateProfile = async (userId, data) => publicUser(await prisma.user.update({ where: { id: userId }, data }));

export async function deleteAccount(userId, password) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (user.role === "ADMIN") throw new HttpError(403, "Administrator accounts cannot be self-deleted.");
  if (!(await verifyPassword(user.passwordHash, password))) throw new HttpError(400, "Password is incorrect.");
  // Deactivate + anonymize rather than hard delete, so case history stays consistent.
  await destroyAllSessions(userId);
  await prisma.user.update({ where: { id: userId }, data: { isActive: false, email: `deleted-${userId}@deleted.invalid`, firstName: "Deleted", lastName: "User", phone: null } });
}
