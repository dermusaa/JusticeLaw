import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/env.js", () => ({
  env: {
    NODE_ENV: "production",
    MAIL_FROM: "sender@example.test",
    MAILJET_API_KEY: "test-key",
    MAILJET_API_SECRET: "test-secret",
  },
}));

import { deliver as sendMail } from "../src/services/mailService.js";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const message = { to: "fixture@example.test", subject: "Verify account", text: "Synthetic verification link" };

describe("HTTPS email delivery", () => {
  it("posts an authenticated request with tracking disabled", async () => {
    const fetch = vi.fn(async () => Response.json({ Messages: [{ Status: "success" }] }));
    vi.stubGlobal("fetch", fetch);
    await sendMail(message);
    expect(fetch).toHaveBeenCalledOnce();
    const [[url, options]] = fetch.mock.calls;
    expect(url).toBe("https://api.mailjet.com/v3.1/send");
    expect(options.headers.Authorization).toBe(`Basic ${Buffer.from("test-key:test-secret").toString("base64")}`);
    expect(options.redirect).toBe("error");
    expect(JSON.parse(options.body)).toEqual({
      Messages: [{
        From: { Email: "sender@example.test", Name: "JusticeLaw" },
        To: [{ Email: message.to }],
        Subject: message.subject,
        TextPart: message.text,
        TrackClicks: "disabled",
        TrackOpens: "disabled",
      }],
    });
  });

  it("reports failures without exposing recipients, message contents or credentials", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async () => new Response("provider diagnostics", { status: 429 })));
    await sendMail(message);
    expect(log.mock.calls).toEqual([["Email delivery failed."]]);
  });
});
