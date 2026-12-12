import { createServer } from "node:net";
import { randomBytes } from "node:crypto";
import { describe, it, expect, vi } from "vitest";

const create = vi.hoisted(() => vi.fn());
vi.mock("../src/config/prisma.js", () => ({ prisma: { auditLog: { create } } }));
vi.mock("../src/config/env.js", async () => ({
  env: { DATA_KEY: (await import("node:crypto")).randomBytes(32).toString("hex") },
}));

import { base32, totp } from "../src/services/factorService.js";
import { seal, open } from "../src/utils/seal.js";
import { scanPdf } from "../src/services/scanService.js";
import { audit, auditHealth, retryAudit } from "../src/services/auditService.js";

describe("administrator factors and encrypted jobs", () => {
  it("matches RFC 6238 SHA1 test vectors truncated to six digits", () => {
    const key = Buffer.from("12345678901234567890");
    expect(totp(key, 1)).toBe("287082");
    expect(totp(key, Math.floor(1111111109/30))).toBe("081804");
    expect(totp(key, Math.floor(20000000000/30))).toBe("353130");
  });
  it("encodes an unpadded Base32 setup key", () => {
    expect(base32(Buffer.from("foobar"))).toBe("MZXW6YTBOI");
  });
  it("binds authenticated ciphertext to a single purpose and record", () => {
    const text = randomBytes(32).toString("hex");
    const encrypted = seal(text, "totp:1");
    expect(open(encrypted, "totp:1")).toBe(text);
    expect(() => open(encrypted, "mail:1")).toThrow();
    expect(() => open(encrypted, "totp:2")).toThrow();
    const bytes = Buffer.from(encrypted, "base64");
    bytes[18] ^= 1;
    expect(() => open(bytes.toString("base64"), "totp:1")).toThrow();
  });
});

describe("private document scanning", () => {
  it("quarantines when no scanner is configured", async () => {
    expect(await scanPdf(Buffer.from("fixture"))).toBe("QUARANTINED");
  });
  it.each([
    ["stream: OK\0", "CLEAN"],
    ["stream: Fixture FOUND\0", "BLOCKED"],
    ["stream: OK", "QUARANTINED"],
    ["stream: ERROR\0", "QUARANTINED"],
    ["unknown: OK\0", "QUARANTINED"],
  ])("handles local scanner reply %j", async (reply, verdict) => {
    const server = createServer(socket => socket.once("data", () => socket.end(reply)));
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    try { expect(await scanPdf(Buffer.from("fixture"), server.address().port)).toBe(verdict); }
    finally { server.close(); }
  });
});

it("retries audit failures using the same event ID without logging private data", async () => {
  const spy = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    create.mockRejectedValueOnce(new Error("private")).mockResolvedValueOnce({});
    await audit("actor", "example", "Case", "example");
    expect(auditHealth().pending).toBe(1);
    expect(JSON.stringify(spy.mock.calls)).not.toContain("private");
    await retryAudit();
    expect(create.mock.calls[0][0].data.id).toBe(create.mock.calls[1][0].data.id);
    expect(auditHealth().pending).toBe(0);
  } finally { spy.mockRestore(); }
});
