import { describe, expect, it, vi } from "vitest";
import request from "supertest";

const db = vi.hoisted(() => ({
  document: { findFirst: vi.fn(), create: vi.fn() },
  case: { findFirst: vi.fn(), findUnique: vi.fn() },
  conversation: { findFirst: vi.fn() },
  $transaction: vi.fn(async fn => fn(db)),
}));
vi.mock("../src/config/prisma.js", () => ({ prisma: db }));
vi.mock("../src/services/sessionService.js", () => ({
  getSessionUser: async role => role && ({ user: { id: "owner", role }, sessionId: "session" }),
  SESSION_TTL_MS: 3600000,
}));

const { createApp } = await import("../src/app.js");
const { csrfFor } = await import("../src/utils/tokens.js");
const app = createApp();
const id = "a".repeat(25);
const url = "/api/documents/" + id;
const as = (req, role = "CLIENT") => req.set("Cookie", "jl_sid=" + role).set("X-CSRF-Token", csrfFor("session"));
const upload = () => as(request(app).post(url + "?name=brief.pdf")).type("application/pdf");

describe("private records", () => {
  it("keeps office messages and the participant list private", async () => {
    await as(request(app).get("/api/office")).expect(403);
    await as(request(app).get("/api/office/" + id)).expect(404);
    await as(request(app).post("/api/office/" + id)).send({ body: "Hello" }).expect(404);
  });
  it("requires login and CSRF before parsing uploads", async () => {
    await request(app).get(url).expect(401);
    await request(app).post(url).set("Cookie", "jl_sid=CLIENT").expect(403);
  });
  it("rejects invalid and oversized documents before storage", async () => {
    await upload().send(Buffer.from("other format")).expect(400);
    await upload().send(Buffer.alloc(2097153)).expect(413);
    expect(db.document.create).not.toHaveBeenCalled();
  });
  it.each([
    ["CLIENT", { clientId: "owner" }],
    ["LAWYER", { lawyer: { userId: "owner" } }],
  ])("scopes %s downloads and case details", async (role, scope) => {
    await as(request(app).get(url), role).expect(404);
    expect(db.document.findFirst.mock.lastCall[0].where).toEqual({ id, case: scope, deletedAt: null, scanState: "CLEAN" });
    await as(request(app).get("/api/cases/" + id), role).expect(404);
    const query = db.case.findUnique.mock.lastCall[0];
    expect(query.where).toEqual({ id, ...scope });
    if (role === "CLIENT") {
      expect(query.select.notes).toBeUndefined();
      expect(query.select.updates.where).toEqual({ visibleToClient: true });
    }
  });
  it("scopes uploads and thread creation to the case owner", async () => {
    await upload().send(Buffer.from("%PDF-1.4\n%%EOF")).expect(404);
    await as(request(app).post("/api/portal/cases/" + id + "/conversation")).expect(404);
    for (const [query] of db.case.findFirst.mock.calls) {
      expect(query.where).toEqual({ id, clientId: "owner" });
    }
    expect(db.document.create).not.toHaveBeenCalled();
  });
  it("requires current assignment for a lawyer to message about a case", async () => {
    await as(request(app).post("/api/portal/conversations/" + id + "/messages"), "LAWYER")
      .send({ body: "Hello" }).expect(404);
    const lawyer = { userId: "owner" };
    expect(db.conversation.findFirst.mock.lastCall[0].where).toEqual({
      id, lawyer, OR: [{ caseId: null }, { case: { lawyer } }],
    });
  });
});
