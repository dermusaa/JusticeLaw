// Functional checks (positive + negative) for the Stage G security fixes. Prisma is mocked: no DB needed.
import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

const db = vi.hoisted(() => {
  const m = () => ({ findUnique: vi.fn(), findMany: vi.fn(async () => []), create: vi.fn(async ({ data }) => data), update: vi.fn(async ({ data }) => data), delete: vi.fn(async () => ({})), deleteMany: vi.fn(async () => ({ count: 0 })), count: vi.fn(async () => 0) });
  return { user: m(), session: m(), passwordResetToken: m(), verificationToken: m(), consultationRequest: m(),
    practiceArea: { findFirst: vi.fn(async ({ where }) => where.name === "Family Law" ? { name: where.name } : null) },
    contactRequest: m(), auditLog: m(), $transaction: vi.fn(async (ops) => Promise.all(ops)) };
});
vi.mock("../src/config/prisma.js", () => ({ prisma: db }));
vi.mock("../src/services/passwordService.js", () => ({
  DUMMY_HASH: "dummy", hashPassword: vi.fn(async (p) => `h:${p}`), verifyPassword: vi.fn(async (h, p) => h === `h:${p}`),
}));
vi.mock("../src/services/mailService.js", () => ({
  sendMail: vi.fn(async () => {}),
  notifyIntake: vi.fn(async () => {}),
}));

const auth = await import("../src/services/authService.js");
const throttle = await import("../src/services/loginThrottle.js");
const sessions = await import("../src/services/sessionService.js");
const admin = await import("../src/services/adminService.js");
const { createApp } = await import("../src/app.js");
const { sha256 } = await import("../src/utils/tokens.js");

const verified = { id: "u1", email: "a@example.com", passwordHash: "h:correct-password", isActive: true, emailVerifiedAt: new Date(), role: "CLIENT" };
beforeEach(() => { vi.clearAllMocks(); throttle._resetThrottle(); });

describe("per-account login throttling", () => {
  it("allows a correct password and hides the hash", async () => {
    db.user.findUnique.mockResolvedValue(verified);
    const u = await auth.login(verified.email, "correct-password");
    expect(u.id).toBe("u1"); expect(u.passwordHash).toBeUndefined();
  });
  it("locks the account after 5 failures, even for the correct password, with the generic message", async () => {
    db.user.findUnique.mockResolvedValue(verified);
    for (let i = 0; i < throttle.THROTTLE.MAX_FAILURES; i++) await expect(auth.login(verified.email, "wrong")).rejects.toMatchObject({ status: 401 });
    await expect(auth.login(verified.email, "correct-password")).rejects.toMatchObject({ status: 401, message: "Invalid email or password." });
  });
  it("throttles unknown emails identically (no enumeration)", async () => {
    db.user.findUnique.mockResolvedValue(null);
    for (let i = 0; i < 6; i++) await expect(auth.login("ghost@example.com", "x")).rejects.toMatchObject({ status: 401, message: "Invalid email or password." });
    expect(throttle.isLocked("ghost@example.com")).toBe(true);
  });
  it("a success resets the failure counter", async () => {
    db.user.findUnique.mockResolvedValue(verified);
    for (let i = 0; i < 4; i++) await auth.login(verified.email, "wrong").catch(() => {});
    await auth.login(verified.email, "correct-password");
    for (let i = 0; i < 4; i++) await auth.login(verified.email, "wrong").catch(() => {});
    expect(throttle.isLocked(verified.email)).toBe(false);
  });
  it("rejects unverified accounts only after a correct password", async () => {
    db.user.findUnique.mockResolvedValue({ ...verified, emailVerifiedAt: null });
    await expect(auth.login(verified.email, "correct-password")).rejects.toMatchObject({ status: 403 });
    await expect(auth.login(verified.email, "wrong")).rejects.toMatchObject({ status: 401 });
  });
});

describe("password reset tokens", () => {
  it("expire after 15 minutes and revoke earlier unused tokens", async () => {
    db.user.findUnique.mockResolvedValue(verified);
    const t0 = Date.now();
    await auth.requestPasswordReset(verified.email);
    expect(db.passwordResetToken.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1", usedAt: null } });
    const { data } = db.passwordResetToken.create.mock.calls[0][0];
    expect(data.expiresAt.getTime() - t0).toBeGreaterThan(14.9 * 60e3);
    expect(data.expiresAt.getTime() - t0).toBeLessThanOrEqual(15 * 60e3 + 1000);
    expect(data.tokenHash).toMatch(/^[a-f0-9]{64}$/); // stored hashed, never raw
  });
  it("is silent for unknown emails", async () => {
    db.user.findUnique.mockResolvedValue(null);
    await expect(auth.requestPasswordReset("ghost@example.com")).resolves.toBeUndefined();
    expect(db.passwordResetToken.create).not.toHaveBeenCalled();
  });
  it("rejects expired and used tokens; a valid one is consumed and logs out everywhere", async () => {
    db.passwordResetToken.findUnique.mockResolvedValueOnce({ id: "r", userId: "u1", usedAt: null, expiresAt: new Date(Date.now() - 1) });
    await expect(auth.resetPassword("t", "new-password-123")).rejects.toMatchObject({ status: 400 });
    db.passwordResetToken.findUnique.mockResolvedValueOnce({ id: "r", userId: "u1", usedAt: new Date(), expiresAt: new Date(Date.now() + 6e4) });
    await expect(auth.resetPassword("t", "new-password-123")).rejects.toMatchObject({ status: 400 });
    db.passwordResetToken.findUnique.mockResolvedValueOnce({ id: "r", userId: "u1", usedAt: null, expiresAt: new Date(Date.now() + 6e4) });
    await auth.resetPassword("t", "new-password-123");
    expect(db.passwordResetToken.update).toHaveBeenCalledWith(expect.objectContaining({ data: { usedAt: expect.any(Date) } }));
    expect(db.session.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1" } });
  });
});

describe("register timing", () => {
  it("hashes a password even when the email already exists", async () => {
    const { hashPassword } = await import("../src/services/passwordService.js");
    db.user.findUnique.mockResolvedValue(verified);
    await auth.register({ email: verified.email, password: "whatever-123456", firstName: "A", lastName: "B" });
    expect(hashPassword).toHaveBeenCalled(); expect(db.user.create).not.toHaveBeenCalled();
  });
});

describe("session inactivity timeout", () => {
  const live = (lastSeenAt) => ({ id: "s", expiresAt: new Date(Date.now() + 6e5), lastSeenAt, user: { ...verified } });
  it("accepts a recently active session", async () => {
    db.session.findUnique.mockResolvedValue(live(new Date()));
    expect((await sessions.getSessionUser("tok")).user.id).toBe("u1");
  });
  it("rejects and deletes a session idle for over 30 minutes", async () => {
    db.session.findUnique.mockResolvedValue(live(new Date(Date.now() - sessions.IDLE_TIMEOUT_MS - 1000)));
    expect(await sessions.getSessionUser("tok")).toBeNull();
    expect(db.session.delete).toHaveBeenCalled();
  });
  it("ignores oversized cookies without a DB lookup", async () => {
    expect(await sessions.getSessionUser("x".repeat(500))).toBeNull();
    expect(db.session.findUnique).not.toHaveBeenCalled();
  });
});

describe("admin safeguards", () => {
  it("refuses to deactivate the last active administrator", async () => {
    db.user.findUnique.mockResolvedValue({ role: "ADMIN" }); db.user.count.mockResolvedValue(0);
    await expect(admin.setUserActive("a1", "a2", false)).rejects.toMatchObject({ status: 400 });
    expect(db.user.update).not.toHaveBeenCalled();
  });
  it("allows deactivating an admin when another admin remains, and ends their sessions", async () => {
    db.user.findUnique.mockResolvedValue({ role: "ADMIN" }); db.user.count.mockResolvedValue(1);
    db.user.update.mockResolvedValue({ id: "a2", isActive: false });
    await admin.setUserActive("a1", "a2", false);
    expect(db.session.deleteMany).toHaveBeenCalledWith({ where: { userId: "a2" } });
  });
  it("refuses self-deactivation", async () => {
    await expect(admin.setUserActive("a1", "a1", false)).rejects.toMatchObject({ status: 400 });
  });
});

describe("HTTP layer", () => {
  const app = createApp();
  const sid = "s".repeat(64);
  const asAdmin = () => db.session.findUnique.mockResolvedValue({ id: sha256(sid), factorVersion: "v1", expiresAt: new Date(Date.now() + 6e5), lastSeenAt: new Date(), user: { ...verified, adminFactor: { version: "v1" }, id: "admin1", role: "ADMIN" } });

  it("login rotates the session: an existing cookie's session is destroyed", async () => {
    db.user.findUnique.mockResolvedValue(verified);
    db.session.findUnique.mockResolvedValue(null);
    const res = await request(app).post("/api/auth/login").set("Cookie", "jl_sid=attacker-fixed").send({ email: verified.email, password: "correct-password" });
    expect(res.status).toBe(200);
    expect(db.session.deleteMany).toHaveBeenCalledWith({ where: { id: sha256("attacker-fixed") } });
    const cookie = res.headers["set-cookie"][0];
    expect(cookie).toMatch(/HttpOnly/); expect(cookie).toMatch(/SameSite=Lax/); expect(cookie).not.toContain("attacker-fixed");
  });
  it("health no longer exposes uptime", async () => {
    const res = await request(app).get("/api/health");
    expect(res.body).toEqual({ status: "ok" });
  });
  it("malformed JSON gets a clean 400", async () => {
    const res = await request(app).post("/api/contact").set("Content-Type", "application/json").send("{bad");
    expect(res.status).toBe(400); expect(res.body.error).toBe("Malformed JSON body.");
  });
  it("invalid :id params return 404 before reaching the database", async () => {
    asAdmin();
    const res = await request(app).get("/api/cases/..%2F..%2Fetc").set("Cookie", `jl_sid=${sid}`);
    expect(res.status).toBe(404);
  });
  it("admin consultation routes require the ADMIN role", async () => {
    db.session.findUnique.mockResolvedValue({ id: sha256(sid), expiresAt: new Date(Date.now() + 6e5), lastSeenAt: new Date(), user: { ...verified } });
    const res = await request(app).get("/api/admin/consultations").set("Cookie", `jl_sid=${sid}`);
    expect(res.status).toBe(403);
    const anon = await request(app).get("/api/admin/consultations");
    expect(anon.status).toBe(401);
  });
});

describe("POST /api/consultations", () => {
  const valid = { name: "Test User", email: "t@example.com", phone: "+1 555 010 0200", practiceArea: "Family Law", message: "I need advice about a custody matter." };
  it("stores a valid booking and strips unexpected fields", async () => {
    const res = await request(createApp()).post("/api/consultations").send({ ...valid, status: "RESOLVED", id: "x" });
    expect(res.status).toBe(201);
    const { data } = db.consultationRequest.create.mock.calls[0][0];
    expect(data).toEqual({ name: valid.name, email: valid.email, phone: valid.phone, practiceArea: valid.practiceArea, message: valid.message });
  });
  it("rejects a practice area outside the allowlist and bad phones", async () => {
    const res = await request(createApp()).post("/api/consultations").send({ ...valid, practiceArea: "Hacking", phone: "abc" });
    expect(res.status).toBe(400); expect(res.body.fields.phone).toBeDefined();
    const rejectedArea = await request(createApp()).post("/api/consultations").send({ ...valid, practiceArea: "Unknown Area" });
    expect(rejectedArea.status).toBe(400);
    expect(rejectedArea.body.fields.practiceArea).toBeDefined();
    expect(db.consultationRequest.create).not.toHaveBeenCalled();
  });
  it("drops honeypot submissions silently", async () => {
    const res = await request(createApp()).post("/api/consultations").send({ ...valid, website: "spam" });
    expect(res.status).toBe(201); expect(db.consultationRequest.create).not.toHaveBeenCalled();
  });
  it("rejects cross-origin posts", async () => {
    const res = await request(createApp()).post("/api/consultations").set("Origin", "https://evil.example").send(valid);
    expect(res.status).toBe(403);
  });
});
