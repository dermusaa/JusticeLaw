import nodemailer from "nodemailer";
import { env } from "../config/env.js";

const transport = env.SMTP_URL && env.MAIL_FROM ? nodemailer.createTransport({
  url: env.SMTP_URL,
  requireTLS: env.NODE_ENV === "production",
  connectionTimeout: 5000,
  greetingTimeout: 5000,
  socketTimeout: 10000,
}) : null;
export async function sendMail({ to, subject, text }) {
  if (!transport || env.NODE_ENV === "test") return;
  try {
    await transport.sendMail({ from: env.MAIL_FROM, to, subject, text });
  } catch {
    // SMTP errors can contain message data or connection credentials.
    console.error("Email delivery failed.");
  }
}

export async function notifyIntake() {
  if (!env.INTAKE_NOTIFY_EMAIL) return;
  const inbox = new URL(env.CLIENT_ORIGIN);
  inbox.hash = "/admin";
  await sendMail({
    to: env.INTAKE_NOTIFY_EMAIL,
    subject: "New JusticeLaw intake request",
    text: `Sign in to the JusticeLaw admin dashboard to review the new request: ${inbox.href}`,
  });
}
