import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import { mkdirSync } from "fs";
import { db } from "@workspace/db";
import {
  certificateBatchesTable,
  certificatesTable,
  emailLogsTable,
} from "@workspace/db";
import { eq, and, sql, desc, count } from "drizzle-orm";
import {
  GetBatchParams,
  DeleteBatchParams,
  SendBatchEmailsParams,
  SendBatchEmailsBody,
  ListCertificatesQueryParams,
  ListEmailLogsQueryParams,
} from "@workspace/api-zod";
import { parseExcelFile } from "../lib/excel.js";
import { generateCertificate, generatePlainCertificate } from "../lib/certificates.js";
import { sendEmail } from "../lib/mailer.js";
import { UPLOADS_DIR, ensureDataDirs } from "../lib/files.js";
import type { EmailLog } from "@workspace/db";

ensureDataDirs();

const upload = multer({
  dest: UPLOADS_DIR,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
});

const router: IRouter = Router();

// ─── List batches ───────────────────────────────────────────────────────────
router.get("/dean-list/batches", async (req, res): Promise<void> => {
  const batches = await db
    .select({
      id: certificateBatchesTable.id,
      batchName: certificateBatchesTable.batchName,
      semester: certificateBatchesTable.semester,
      academicYear: certificateBatchesTable.academicYear,
      status: certificateBatchesTable.status,
      createdAt: certificateBatchesTable.createdAt,
      templatePath: certificateBatchesTable.templatePath,
    })
    .from(certificateBatchesTable)
    .orderBy(desc(certificateBatchesTable.createdAt));

  // Get counts per batch
  const counts = await db
    .select({
      batchId: certificatesTable.batchId,
      total: count(),
      sent: sql<number>`count(*) filter (where status = 'sent')`.as("sent"),
      failed: sql<number>`count(*) filter (where status = 'failed')`.as("failed"),
    })
    .from(certificatesTable)
    .groupBy(certificatesTable.batchId);

  const countMap = Object.fromEntries(counts.map((c) => [c.batchId, c]));

  const result = batches.map((b) => {
    const c = countMap[b.id];
    return {
      id: b.id,
      batchName: b.batchName,
      semester: b.semester,
      academicYear: b.academicYear,
      status: b.status,
      createdAt: b.createdAt,
      studentCount: Number(c?.total ?? 0),
      sentCount: Number(c?.sent ?? 0),
      failedCount: Number(c?.failed ?? 0),
      hasTemplate: !!b.templatePath,
    };
  });

  res.json(result);
});

// ─── Create batch ────────────────────────────────────────────────────────────
router.post(
  "/dean-list/batches",
  upload.fields([
    { name: "excelFile", maxCount: 1 },
    { name: "templateFile", maxCount: 1 },
  ]),
  async (req, res): Promise<void> => {
    const files = req.files as Record<string, Express.Multer.File[]>;
    const excelFiles = files?.["excelFile"];
    const templateFiles = files?.["templateFile"];

    if (!excelFiles || excelFiles.length === 0) {
      res.status(400).json({ error: "Excel file is required." });
      return;
    }

    const { batchName, semester, academicYear } = req.body as Record<string, string>;
    if (!batchName || !semester || !academicYear) {
      res.status(400).json({ error: "batchName, semester, and academicYear are required." });
      return;
    }

    try {
      const students = parseExcelFile(excelFiles[0].path);
      if (students.length === 0) {
        res.status(400).json({ error: "No student records found in the Excel file." });
        return;
      }

      const templatePath = templateFiles?.[0]?.path ?? null;

      const [batch] = await db
        .insert(certificateBatchesTable)
        .values({ batchName, semester, academicYear, status: "processing", templatePath })
        .returning();

      // Insert certificate rows
      await db.insert(certificatesTable).values(
        students.map((s) => ({
          batchId: batch.id,
          studentId: s.studentId,
          studentName: s.studentName,
          email: s.email,
          college: s.college,
          gpa: s.gpa,
          creditHours: s.creditHours,
          semester: s.semester || semester,
          academicYear: s.academicYear || academicYear,
          status: "pending" as const,
        }))
      );

      // Generate certificates
      for (const student of students) {
        try {
          const certPath = templatePath
            ? generateCertificate(templatePath, student, batch.id)
            : generatePlainCertificate(student, batch.id);

          await db
            .update(certificatesTable)
            .set({ certificatePath: certPath })
            .where(
              and(
                eq(certificatesTable.batchId, batch.id),
                eq(certificatesTable.studentId, student.studentId)
              )
            );
        } catch (_err) {
          // Certificate generation failed for one student — continue
        }
      }

      await db
        .update(certificateBatchesTable)
        .set({ status: "ready" })
        .where(eq(certificateBatchesTable.id, batch.id));

      res.status(201).json({
        id: batch.id,
        batchName: batch.batchName,
        semester: batch.semester,
        academicYear: batch.academicYear,
        status: "ready",
        createdAt: batch.createdAt,
        studentCount: students.length,
        sentCount: 0,
        failedCount: 0,
        hasTemplate: !!templatePath,
      });
    } catch (err) {
      req.log.error({ err }, "Failed to create batch");
      const msg = err instanceof Error ? err.message : "Unknown error";
      res.status(400).json({ error: msg });
    }
  }
);

// ─── Get batch detail ────────────────────────────────────────────────────────
router.get("/dean-list/batches/:batchId", async (req, res): Promise<void> => {
  const params = GetBatchParams.safeParse({ batchId: req.params.batchId });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [batch] = await db
    .select()
    .from(certificateBatchesTable)
    .where(eq(certificateBatchesTable.id, params.data.batchId));

  if (!batch) {
    res.status(404).json({ error: "Batch not found" });
    return;
  }

  const certs = await db
    .select()
    .from(certificatesTable)
    .where(eq(certificatesTable.batchId, batch.id))
    .orderBy(certificatesTable.studentName);

  const sentCount = certs.filter((c) => c.status === "sent").length;
  const failedCount = certs.filter((c) => c.status === "failed").length;

  res.json({
    id: batch.id,
    batchName: batch.batchName,
    semester: batch.semester,
    academicYear: batch.academicYear,
    status: batch.status,
    createdAt: batch.createdAt,
    studentCount: certs.length,
    sentCount,
    failedCount,
    hasTemplate: !!batch.templatePath,
    certificates: certs.map((c) => ({
      id: c.id,
      batchId: c.batchId,
      studentId: c.studentId,
      studentName: c.studentName,
      email: c.email,
      college: c.college,
      gpa: c.gpa,
      creditHours: c.creditHours,
      semester: c.semester,
      academicYear: c.academicYear,
      status: c.status,
      sentAt: c.sentAt,
      errorMessage: c.errorMessage,
    })),
  });
});

// ─── Delete batch ────────────────────────────────────────────────────────────
router.delete("/dean-list/batches/:batchId", async (req, res): Promise<void> => {
  const params = DeleteBatchParams.safeParse({ batchId: req.params.batchId });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(certificateBatchesTable)
    .where(eq(certificateBatchesTable.id, params.data.batchId))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Batch not found" });
    return;
  }

  res.sendStatus(204);
});

// ─── Send batch emails ───────────────────────────────────────────────────────
router.post("/dean-list/batches/:batchId/send", async (req, res): Promise<void> => {
  const params = SendBatchEmailsParams.safeParse({ batchId: req.params.batchId });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = SendBatchEmailsBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [batch] = await db
    .select()
    .from(certificateBatchesTable)
    .where(eq(certificateBatchesTable.id, params.data.batchId));

  if (!batch) {
    res.status(404).json({ error: "Batch not found" });
    return;
  }

  const certs = await db
    .select()
    .from(certificatesTable)
    .where(eq(certificatesTable.batchId, batch.id));

  await db
    .update(certificateBatchesTable)
    .set({ status: "sending" })
    .where(eq(certificateBatchesTable.id, batch.id));

  let sent = 0;
  let failed = 0;
  const errors: string[] = [];

  for (const cert of certs) {
    try {
      const html = body.data.emailBody
        .replace(/\n/g, "<br>")
        .replace(/\{\{studentName\}\}/g, cert.studentName)
        .replace(/\{\{studentId\}\}/g, cert.studentId)
        .replace(/\{\{gpa\}\}/g, String(cert.gpa))
        .replace(/\{\{college\}\}/g, cert.college);

      const attachments =
        cert.certificatePath
          ? [{ filename: `Certificate_${cert.studentId}.docx`, path: cert.certificatePath }]
          : [];

      await sendEmail({
        to: cert.email,
        toName: cert.studentName,
        subject: body.data.emailSubject,
        html,
        attachments,
      });

      await db
        .update(certificatesTable)
        .set({ status: "sent", sentAt: new Date(), errorMessage: null })
        .where(eq(certificatesTable.id, cert.id));

      await db.insert(emailLogsTable).values({
        batchId: batch.id,
        recipientEmail: cert.email,
        recipientName: cert.studentName,
        subject: body.data.emailSubject,
        status: "sent",
      });

      sent++;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      failed++;
      errors.push(`${cert.studentName} <${cert.email}>: ${msg}`);

      await db
        .update(certificatesTable)
        .set({ status: "failed", errorMessage: msg })
        .where(eq(certificatesTable.id, cert.id));

      await db.insert(emailLogsTable).values({
        batchId: batch.id,
        recipientEmail: cert.email,
        recipientName: cert.studentName,
        subject: body.data.emailSubject,
        status: "failed",
        errorMessage: msg,
      });
    }
  }

  const finalStatus = failed === 0 ? "completed" : sent === 0 ? "failed" : "completed";
  await db
    .update(certificateBatchesTable)
    .set({ status: finalStatus })
    .where(eq(certificateBatchesTable.id, batch.id));

  res.json({ sent, failed, total: certs.length, errors });
});

// ─── List certificates ───────────────────────────────────────────────────────
router.get("/dean-list/certificates", async (req, res): Promise<void> => {
  const qp = ListCertificatesQueryParams.safeParse(req.query);
  if (!qp.success) {
    res.status(400).json({ error: qp.error.message });
    return;
  }

  let query = db.select().from(certificatesTable).$dynamic();
  const conditions = [];
  if (qp.data.batchId) conditions.push(eq(certificatesTable.batchId, qp.data.batchId));
  if (qp.data.status) conditions.push(eq(certificatesTable.status, qp.data.status));
  if (conditions.length) query = query.where(and(...conditions));

  const certs = await query.orderBy(certificatesTable.studentName);
  res.json(
    certs.map((c) => ({
      id: c.id,
      batchId: c.batchId,
      studentId: c.studentId,
      studentName: c.studentName,
      email: c.email,
      college: c.college,
      gpa: c.gpa,
      creditHours: c.creditHours,
      semester: c.semester,
      academicYear: c.academicYear,
      status: c.status,
      sentAt: c.sentAt,
      errorMessage: c.errorMessage,
    }))
  );
});

// ─── Email logs ──────────────────────────────────────────────────────────────
router.get("/dean-list/email-logs", async (req, res): Promise<void> => {
  const qp = ListEmailLogsQueryParams.safeParse(req.query);
  if (!qp.success) {
    res.status(400).json({ error: qp.error.message });
    return;
  }

  const limit = qp.data.limit ?? 50;
  const offset = qp.data.offset ?? 0;

  let baseQuery = db.select().from(emailLogsTable).$dynamic();
  if (qp.data.batchId) baseQuery = baseQuery.where(eq(emailLogsTable.batchId, qp.data.batchId));

  const [logs, totalResult] = await Promise.all([
    baseQuery.orderBy(desc(emailLogsTable.sentAt)).limit(limit).offset(offset),
    db
      .select({ count: count() })
      .from(emailLogsTable)
      .then((r) => r[0]?.count ?? 0),
  ]);

  res.json({
    logs: logs.map((l: EmailLog) => ({
      id: l.id,
      batchId: l.batchId,
      recipientEmail: l.recipientEmail,
      recipientName: l.recipientName,
      subject: l.subject,
      status: l.status,
      errorMessage: l.errorMessage,
      sentAt: l.sentAt,
    })),
    total: Number(totalResult),
  });
});

// ─── Stats ───────────────────────────────────────────────────────────────────
router.get("/dean-list/stats", async (_req, res): Promise<void> => {
  const [batchCount, certStats, recentBatches] = await Promise.all([
    db.select({ count: count() }).from(certificateBatchesTable),
    db.select({
      total: count(),
      sent: sql<number>`count(*) filter (where status = 'sent')`.as("sent"),
      failed: sql<number>`count(*) filter (where status = 'failed')`.as("failed"),
    }).from(certificatesTable),
    db.select().from(certificateBatchesTable).orderBy(desc(certificateBatchesTable.createdAt)).limit(5),
  ]);

  const counts = await db
    .select({
      batchId: certificatesTable.batchId,
      total: count(),
      sent: sql<number>`count(*) filter (where status = 'sent')`.as("sent"),
      failed: sql<number>`count(*) filter (where status = 'failed')`.as("failed"),
    })
    .from(certificatesTable)
    .groupBy(certificatesTable.batchId);

  const countMap = Object.fromEntries(counts.map((c) => [c.batchId, c]));

  res.json({
    totalBatches: Number(batchCount[0]?.count ?? 0),
    totalCertificates: Number(certStats[0]?.total ?? 0),
    totalSent: Number(certStats[0]?.sent ?? 0),
    totalFailed: Number(certStats[0]?.failed ?? 0),
    recentBatches: recentBatches.map((b) => {
      const c = countMap[b.id];
      return {
        id: b.id,
        batchName: b.batchName,
        semester: b.semester,
        academicYear: b.academicYear,
        status: b.status,
        createdAt: b.createdAt,
        studentCount: Number(c?.total ?? 0),
        sentCount: Number(c?.sent ?? 0),
        failedCount: Number(c?.failed ?? 0),
        hasTemplate: !!b.templatePath,
      };
    }),
  });
});

export default router;
