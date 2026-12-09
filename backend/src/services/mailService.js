import nodemailer from "nodemailer";
import { env } from "../config/env.js";

const transport = env.SMTP_URL && env.MAIL_FROM ? nodemailer.createTransport(env.SMTP_URL) : null;
export async function sendMail({ to, subject, text }) {
  if (!transport || env.NODE_ENV === "test") return;
  try {
    await transport.sendMail({ from: env.MAIL_FROM, to, subject, text });
  } catch {
    // SMTP errors can contain message data or connection credentials.
    console.error("Account email delivery failed.");
  }
}
