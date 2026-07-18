import nodemailer from "nodemailer";
import { db } from "@workspace/db";
import { settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger.js";

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
}

async function getSmtpConfig(): Promise<SmtpConfig | null> {
  const rows = await db.select().from(settingsTable);
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  if (!map["smtp_host"]) return null;
  return {
    host: map["smtp_host"],
    port: parseInt(map["smtp_port"] ?? "587", 10),
    secure: map["smtp_secure"] === "true",
    username: map["smtp_username"] ?? "",
    password: map["smtp_password"] ?? "",
    fromName: map["smtp_from_name"] ?? "Academic Advising Unit",
    fromEmail: map["smtp_from_email"] ?? map["smtp_username"] ?? "",
  };
}

export async function sendEmail(options: {
  to: string;
  toName: string;
  subject: string;
  html: string;
  text?: string;
  attachments?: Array<{ filename: string; path: string }>;
}): Promise<void> {
  const config = await getSmtpConfig();
  if (!config) throw new Error("SMTP not configured. Please configure email settings first.");

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: { user: config.username, pass: config.password },
  });

  await transporter.sendMail({
    from: `"${config.fromName}" <${config.fromEmail}>`,
    to: `"${options.toName}" <${options.to}>`,
    subject: options.subject,
    html: options.html,
    text: options.text,
    attachments: options.attachments,
  });
}

export async function testSmtpConfig(testTo: string, config: SmtpConfig): Promise<void> {
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: { user: config.username, pass: config.password },
  });
  await transporter.verify();
  await transporter.sendMail({
    from: `"${config.fromName}" <${config.fromEmail}>`,
    to: testTo,
    subject: "AAU Platform — Test Email",
    text: "If you received this email, your SMTP configuration is working correctly.",
  });
}

export async function saveSmtpConfig(config: SmtpConfig): Promise<void> {
  const pairs: Array<[string, string]> = [
    ["smtp_host", config.host],
    ["smtp_port", String(config.port)],
    ["smtp_secure", String(config.secure)],
    ["smtp_username", config.username],
    ["smtp_password", config.password],
    ["smtp_from_name", config.fromName],
    ["smtp_from_email", config.fromEmail],
  ];

  for (const [key, value] of pairs) {
    await db
      .insert(settingsTable)
      .values({ key, value })
      .onConflictDoUpdate({ target: settingsTable.key, set: { value, updatedAt: new Date() } });
  }
}
