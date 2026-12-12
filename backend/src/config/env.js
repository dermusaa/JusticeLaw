// Central place for environment variables. Fails fast on bad config.
import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  HOST: z.string().min(1).default("127.0.0.1"),
  DATABASE_URL: z.string().default("postgresql://justicelaw:justicelaw@localhost:5432/justicelaw"),
  CLIENT_ORIGIN: z.string().default("http://localhost:5173"),
  CLIENT_WEB_URL: z.url().optional(),
  SMTP_URL: z.string().min(1).optional(),
  MAILJET_API_KEY: z.string().min(1).optional(),
  MAILJET_API_SECRET: z.string().min(1).optional(),
  MAIL_FROM: z.string().min(1).optional(),
  INTAKE_NOTIFY_EMAIL: z.email().optional(),
  // Used from Phase 3 (sessions). Must be long and random in production.
  SESSION_SECRET: z.string().min(16).default("dev-only-change-me-please-123456"),
  // Number of reverse proxies in front of the API (for correct client IPs in rate limiting).
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
  DATA_KEY: z.string().regex(/^[0-9a-f]{64}$/i).optional(),
  CLAMD_PORT: z.coerce.number().int().min(1).max(65535).optional(),
  DOCUMENT_RETENTION_DAYS: z.preprocess(
    value => typeof value === "string" && !value.trim() ? undefined : value,
    z.coerce.number().int().min(0).max(36500).optional(),
  ),
  FRONTEND_DIST: z.string().min(1).optional(),
});

const parsed = schema.safeParse({
  ...process.env,
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || process.env.RENDER_EXTERNAL_URL,
});
if (!parsed.success) {
  console.error("Invalid environment configuration:", parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`));
  process.exit(1);
}
if (parsed.data.NODE_ENV === "production" && parsed.data.SESSION_SECRET.startsWith("dev-only")) {
  console.error("SESSION_SECRET must be set to a strong random value in production.");
  process.exit(1);
}
if (parsed.data.NODE_ENV === "production") {
  if (!parsed.data.DATA_KEY || parsed.data.DATA_KEY.toLowerCase() === parsed.data.SESSION_SECRET.toLowerCase()) {
    console.error("Set a separate DATA_KEY in production.");
    process.exit(1);
  }
  if (parsed.data.SESSION_SECRET.length < 32) { console.error("SESSION_SECRET must be at least 32 characters in production."); process.exit(1); }
  if (!process.env.DATABASE_URL) { console.error("DATABASE_URL must be set explicitly in production."); process.exit(1); }
  const { CLIENT_ORIGIN, CLIENT_WEB_URL, SMTP_URL, MAILJET_API_KEY, MAILJET_API_SECRET, MAIL_FROM } = parsed.data;
  const origin = URL.parse(CLIENT_ORIGIN);
  if (origin?.protocol !== "https:" || origin.origin !== CLIENT_ORIGIN) {
    console.error("CLIENT_ORIGIN must be an exact HTTPS origin in production.");
    process.exit(1);
  }
  if (CLIENT_WEB_URL && new URL(CLIENT_WEB_URL).origin !== CLIENT_ORIGIN) {
    console.error("CLIENT_WEB_URL must use CLIENT_ORIGIN in production.");
    process.exit(1);
  }
  const mailjetConfigured = !!MAILJET_API_KEY && !!MAILJET_API_SECRET;
  if (!MAIL_FROM || (!SMTP_URL && !mailjetConfigured)) {
    console.error("MAIL_FROM and either SMTP_URL or both Mailjet API credentials are required in production.");
    process.exit(1);
  }
  if ((MAILJET_API_KEY || MAILJET_API_SECRET) && (!mailjetConfigured || SMTP_URL || !z.email().safeParse(MAIL_FROM).success)) {
    console.error("Mailjet requires both credentials and a plain sender email address. Configure only one email transport.");
    process.exit(1);
  }
  if (SMTP_URL && !["smtp:", "smtps:"].includes(URL.parse(SMTP_URL)?.protocol)) {
    console.error("SMTP_URL must use smtp or smtps in production.");
    process.exit(1);
  }
}
export const env = parsed.data;
