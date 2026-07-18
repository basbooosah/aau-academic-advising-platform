import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { settingsTable } from "@workspace/db";
import { UpdateEmailSettingsBody, TestEmailSettingsBody } from "@workspace/api-zod";
import { testSmtpConfig, saveSmtpConfig } from "../lib/mailer.js";

const router: IRouter = Router();

// ─── Get email settings ───────────────────────────────────────────────────────
router.get("/settings/email", async (_req, res): Promise<void> => {
  const rows = await db.select().from(settingsTable);
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));

  if (!map["smtp_host"]) {
    res.json({ configured: false });
    return;
  }

  res.json({
    configured: true,
    host: map["smtp_host"] ?? null,
    port: map["smtp_port"] ? parseInt(map["smtp_port"], 10) : null,
    secure: map["smtp_secure"] === "true",
    username: map["smtp_username"] ?? null,
    fromName: map["smtp_from_name"] ?? null,
    fromEmail: map["smtp_from_email"] ?? null,
  });
});

// ─── Update email settings ────────────────────────────────────────────────────
router.put("/settings/email", async (req, res): Promise<void> => {
  const body = UpdateEmailSettingsBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  await saveSmtpConfig(body.data);

  res.json({
    configured: true,
    host: body.data.host,
    port: body.data.port,
    secure: body.data.secure,
    username: body.data.username,
    fromName: body.data.fromName,
    fromEmail: body.data.fromEmail,
  });
});

// ─── Test email settings ──────────────────────────────────────────────────────
router.post("/settings/email/test", async (req, res): Promise<void> => {
  const body = TestEmailSettingsBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  try {
    const rows = await db.select().from(settingsTable);
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));

    if (!map["smtp_host"]) {
      res.json({ success: false, message: "SMTP settings not configured." });
      return;
    }

    await testSmtpConfig(body.data.to, {
      host: map["smtp_host"],
      port: parseInt(map["smtp_port"] ?? "587", 10),
      secure: map["smtp_secure"] === "true",
      username: map["smtp_username"] ?? "",
      password: map["smtp_password"] ?? "",
      fromName: map["smtp_from_name"] ?? "Academic Advising Unit",
      fromEmail: map["smtp_from_email"] ?? map["smtp_username"] ?? "",
    });

    res.json({ success: true, message: `Test email sent to ${body.data.to}` });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    res.json({ success: false, message: msg });
  }
});

export default router;
