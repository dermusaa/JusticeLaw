import { asyncHandler } from "../utils/asyncHandler.js";
import { verifyFactor } from "../services/factorService.js";
import { isLocked, recordFailure, recordSuccess } from "../services/loginThrottle.js";
import { HttpError } from "../utils/asyncHandler.js";
import * as auth from "../services/authService.js";
import { createSession, destroySession, SESSION_TTL_MS } from "../services/sessionService.js";
import { audit } from "../services/auditService.js";
import { COOKIE, cookieOptions } from "../middleware/auth.js";
import { csrfFor, sha256 } from "../utils/tokens.js";

const withCsrf = (user, sessionId) => ({ user, csrfToken: csrfFor(sessionId) });

export const register = asyncHandler(async (req, res) => {
  await auth.register(req.body);
  res.status(201).json({ ok: true, message: "If the email is available, a verification link has been sent." });
});

export const login = asyncHandler(async (req, res) => {
  const user = await auth.login(req.body.email, req.body.password).catch(async error => {
    await audit(null, "auth.login_failed", "User", null, null, req.ip);
    throw error;
  });
  let factorVersion;
  if (user.role === "ADMIN") {
    const key = "factor:" + user.id;
    if (isLocked(key)) throw new HttpError(429, "Too many attempts. Try later.");
    try {
      factorVersion = await verifyFactor(user.id, req.body.code);
      recordSuccess(key);
    } catch (error) {
      recordFailure(key);
      await audit(user.id, "factor.failed", "User", user.id, null, req.ip);
      throw error;
    }
  }
  // Session rotation: never reuse a pre-login session id (prevents fixation); drop the old one.
  if (req.cookies?.[COOKIE]) await destroySession(req.cookies[COOKIE]);
  const token = await createSession(user.id, { factorVersion, ip: req.ip, userAgent: req.get("user-agent") });
  res.cookie(COOKIE, token, cookieOptions(SESSION_TTL_MS));
  await audit(user.id, "auth.login", "User", user.id, null, req.ip);
  res.json(withCsrf(user, sha256(token)));
});

export const logout = asyncHandler(async (req, res) => {
  if (req.cookies?.[COOKIE]) await destroySession(req.cookies[COOKIE]);
  res.clearCookie(COOKIE, cookieOptions());
  res.json({ ok: true });
});

export const me = (req, res) => res.json(req.user ? withCsrf(req.user, req.sessionId) : { user: null });

export const verifyEmail = asyncHandler(async (req, res) => { await auth.verifyEmail(req.body.token); res.json({ ok: true }); });
export const forgotPassword = asyncHandler(async (req, res) => {
  await auth.requestPasswordReset(req.body.email);
  res.json({ ok: true, message: "If an account exists, a reset link has been sent." });
});
export const resetPassword = asyncHandler(async (req, res) => { await auth.resetPassword(req.body.token, req.body.password); res.json({ ok: true }); });
export const changePassword = asyncHandler(async (req, res) => {
  await auth.changePassword(req.user.id, req.body.currentPassword, req.body.newPassword);
  await audit(req.user.id, "auth.password_change", "User", req.user.id, null, req.ip);
  res.clearCookie(COOKIE, cookieOptions());
  res.json({ ok: true, message: "Password changed. Please sign in again." });
});
export const updateProfile = asyncHandler(async (req, res) => res.json({ user: await auth.updateProfile(req.user.id, req.body) }));
export const deleteAccount = asyncHandler(async (req, res) => {
  await auth.deleteAccount(req.user.id, req.body.password);
  await audit(req.user.id, "auth.account_deleted", "User", req.user.id, null, req.ip);
  res.clearCookie(COOKIE, cookieOptions());
  res.json({ ok: true });
});
