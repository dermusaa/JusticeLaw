import { randomUUID } from "node:crypto";
import { prisma } from "../config/prisma.js";
import { open, seal } from "../utils/seal.js";
import nodemailer from "nodemailer";
import { env } from "../config/env.js";

const transport = env.SMTP_URL && env.MAIL_FROM ? nodemailer.createTransport({
  url: env.SMTP_URL,
  requireTLS: env.NODE_ENV === "production",
  connectionTimeout: 5000,
  greetingTimeout: 5000,
  socketTimeout: 10000,
}) : null;

async function sendWithMailjet({ to, subject, text }) {
  const auth = Buffer.from(`${env.MAILJET_API_KEY}:${env.MAILJET_API_SECRET}`).toString("base64");
  const response = await fetch("https://api.mailjet.com/v3.1/send", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    redirect: "error",
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      Messages: [{
        From: { Email: env.MAIL_FROM, Name: "JusticeLaw" },
        To: [{ Email: to }],
        Subject: subject,
        TextPart: text,
        TrackClicks: "disabled",
        TrackOpens: "disabled",
      }],
    }),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error("Mail provider rejected the request.");
  }
  const result = await response.json();
  if (result.Messages?.[0]?.Status !== "success") throw new Error("Mail provider did not accept the message.");
}

export async function deliver({ to, subject, text }) {
  try {
    if (transport) {
      const result = await transport.sendMail({ from: env.MAIL_FROM, to, subject, text });
      if (!result.accepted.length) throw new Error();
    } else if (env.MAILJET_API_KEY && env.MAILJET_API_SECRET && env.MAIL_FROM) {
      await sendWithMailjet({ to, subject, text });
    } else throw new Error();
    return true;
  } catch {
    console.error("Email delivery failed.");
    return false;
  }
}

export function mailData(message, ttl = 86400000) {
  const id = randomUUID();
  return { id, dueAt: new Date(), payload: seal(JSON.stringify(message), "mail:" + id), expiresAt: new Date(Date.now() + ttl) };
}

export async function processJob(job) {
  // A due date in the future leases this attempt across worker restarts.
  const where = { id: job.id, attempts: job.attempts, state: "QUEUED", dueAt: { lte: new Date() } };
  const claim = await prisma.mailJob.updateMany({ where,
    data: { attempts: { increment: 1 }, dueAt: new Date(Date.now() + 120000) } });
  if (!claim.count) return;
  const attempts = job.attempts + 1;
  let ok = false;
  const expired = job.expiresAt <= new Date();
  if (!expired && attempts <= 6) {
    try { ok = await deliver(JSON.parse(open(job.payload, "mail:" + job.id))); }
    catch { console.error("Mail payload unavailable."); }
  }
  const state = ok ? "SENT" : expired ? "EXPIRED" : attempts >= 6 ? "FAILED" : "QUEUED";
  const dueAt = new Date(Date.now() + 15000 * 2 ** (attempts - 1));
  await prisma.mailJob.updateMany({
    where: { id: job.id, attempts, state: "QUEUED" },
    data: { state, ...(state === "QUEUED" ? { dueAt } : { payload: null }) },
  });
}

export async function retryMail() {
  const jobs = await prisma.mailJob.findMany({
    where: { state: "QUEUED", dueAt: { lte: new Date() } }, take: 10, orderBy: { dueAt: "asc" },
  });
  for (const job of jobs) await processJob(job);
}

export async function sendMail(message, ttl) {
  if (env.NODE_ENV === "test") return;
  const job = await prisma.mailJob.create({ data: mailData(message, ttl) });
  await processJob(job).catch(() => console.error("Mail deferred."));
}

export async function notifyIntake() {
  if (!env.INTAKE_NOTIFY_EMAIL) return;
  const inbox = new URL(env.CLIENT_ORIGIN);
  inbox.hash = "/admin";
  await sendMail({
    to: env.INTAKE_NOTIFY_EMAIL,
    subject: "New JusticeLaw intake request",
    text: `Sign in to the JusticeLaw admin dashboard to review the new request: ${inbox.href}`,
  }).catch(() => console.error("Intake notification queue unavailable."));
}
