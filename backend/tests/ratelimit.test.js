import { it, expect, vi } from "vitest";
import request from "supertest";
vi.mock("../src/config/prisma.js", () => ({
  prisma: { auditLog: { create: vi.fn().mockResolvedValue({}) } },
}));
vi.mock("../src/services/authService.js", async () => {
  const { HttpError } = await import("../src/utils/asyncHandler.js");
  return { login: vi.fn(async () => { throw new HttpError(401, "Invalid email or password."); }) };
});
const { createApp } = await import("../src/app.js");

it("login is rate limited after repeated failures", async () => {
  const app = createApp();
  let last;
  for (let i = 0; i < 12; i++) {
    last = await request(app).post("/api/auth/login").send({ email: "a@example.com", password: "wrong" });
    if (i === 0) expect(last.status).toBe(401);
  }
  expect(last.status).toBe(429);
});
