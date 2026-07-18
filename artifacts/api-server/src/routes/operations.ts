import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  certificateBatchesTable, certificatesTable, emailLogsTable,
  workshopsTable, feedbackSurveysTable, feedbackResponsesTable,
} from "@workspace/db";
import { and, count, eq, gte, lte, sql, desc } from "drizzle-orm";
import * as XLSX from "xlsx";

const router: IRouter = Router();

function buildWorkshopFilter(qp: Record<string, string | undefined>) {
  const conds = [];
  if (qp.academicYear) conds.push(eq(workshopsTable.academicYear, qp.academicYear));
  if (qp.semester) conds.push(eq(workshopsTable.semester, qp.semester));
  if (qp.eventType) conds.push(eq(workshopsTable.type, qp.eventType));
  if (qp.audience) conds.push(sql`${workshopsTable.audience} ilike ${`%${qp.audience}%`}`);
  if (qp.campus) conds.push(sql`${workshopsTable.location} ilike ${`%${qp.campus}%`}`);
  return conds;
}

// ─── Operations Stats ────────────────────────────────────────────────────────
router.get("/operations/stats", async (req, res): Promise<void> => {
  const qp = req.query as Record<string, string | undefined>;

  const workshopConds = buildWorkshopFilter(qp);
  let wsQuery = db.select().from(workshopsTable).$dynamic();
  if (workshopConds.length) wsQuery = wsQuery.where(and(...workshopConds));
  const workshops = await wsQuery;

  const now = new Date().toISOString().split("T")[0];
  const byType: Record<string, number> = {};
  let upcoming = 0, completed = 0;
  for (const w of workshops) {
    byType[w.type] = (byType[w.type] ?? 0) + 1;
    if (w.date && w.date >= now && w.status !== "cancelled") upcoming++;
    if (w.status === "completed") completed++;
  }

  const bySemesterMap: Record<string, number> = {};
  for (const w of workshops) {
    const key = `${w.semester}|${w.academicYear}`;
    bySemesterMap[key] = (bySemesterMap[key] ?? 0) + 1;
  }

  // Dean's List stats (no filter applied — global)
  const [certStats] = await db.select({
    totalBatches: sql<number>`count(distinct ${certificateBatchesTable.id})`.as("tb"),
    totalCertificates: count(),
    totalSent: sql<number>`count(*) filter (where ${certificatesTable.status} = 'sent')`.as("ts"),
    totalFailed: sql<number>`count(*) filter (where ${certificatesTable.status} = 'failed')`.as("tf"),
  }).from(certificatesTable).leftJoin(certificateBatchesTable, eq(certificatesTable.batchId, certificateBatchesTable.id));

  const totalSent = Number(certStats?.totalSent ?? 0);
  const totalCerts = Number(certStats?.totalCertificates ?? 0);

  // Email log stats
  const [emailStats] = await db.select({
    sent: sql<number>`count(*) filter (where ${emailLogsTable.status} = 'sent')`.as("es"),
    failed: sql<number>`count(*) filter (where ${emailLogsTable.status} = 'failed')`.as("ef"),
  }).from(emailLogsTable);

  // Feedback stats
  const [surveyCount] = await db.select({ total: count() }).from(feedbackSurveysTable);
  const [responseCount] = await db.select({ total: count() }).from(feedbackResponsesTable);

  // Average satisfaction from scale questions
  const responses = await db.select({ answers: feedbackResponsesTable.answers }).from(feedbackResponsesTable);
  let ratingSum = 0, ratingCount = 0;
  for (const r of responses) {
    const answers = r.answers as Array<{ questionId: number; value: unknown }>;
    for (const a of answers) {
      const v = Number(a.value);
      if (!isNaN(v) && v >= 1 && v <= 5) { ratingSum += v; ratingCount++; }
    }
  }

  res.json({
    workshops: {
      total: workshops.length,
      byType,
      upcoming,
      completed,
      bySemester: Object.entries(bySemesterMap).map(([key, c]) => {
        const [semester, academicYear] = key.split("|");
        return { semester, academicYear, count: c };
      }),
    },
    deanList: {
      totalBatches: Number(certStats?.totalBatches ?? 0),
      totalCertificates: totalCerts,
      totalSent,
      totalFailed: Number(certStats?.totalFailed ?? 0),
      successRate: totalCerts > 0 ? Math.round((totalSent / totalCerts) * 100) : 0,
    },
    emails: {
      totalSent: Number(emailStats?.sent ?? 0),
      totalFailed: Number(emailStats?.failed ?? 0),
    },
    feedback: {
      totalSurveys: Number(surveyCount?.total ?? 0),
      totalResponses: Number(responseCount?.total ?? 0),
      averageSatisfaction: ratingCount > 0 ? Math.round((ratingSum / ratingCount) * 10) / 10 : null,
    },
  });
});

// ─── Operations Trends ───────────────────────────────────────────────────────
router.get("/operations/trends", async (req, res): Promise<void> => {
  const { academicYear } = req.query as Record<string, string | undefined>;

  // Get workshops per month
  let wsQ = db.select({
    month: sql<string>`to_char(${workshopsTable.createdAt}, 'YYYY-MM')`.as("month"),
    count: count(),
  }).from(workshopsTable).groupBy(sql`to_char(${workshopsTable.createdAt}, 'YYYY-MM')`).$dynamic();
  if (academicYear) wsQ = wsQ.where(eq(workshopsTable.academicYear, academicYear));
  const wsByMonth = await wsQ;

  // Emails per month
  const emailsByMonth = await db.select({
    month: sql<string>`to_char(${emailLogsTable.sentAt}, 'YYYY-MM')`.as("month"),
    count: count(),
  }).from(emailLogsTable).where(eq(emailLogsTable.status, "sent")).groupBy(sql`to_char(${emailLogsTable.sentAt}, 'YYYY-MM')`);

  // Certificates per month (by batch creation)
  const certsByMonth = await db.select({
    month: sql<string>`to_char(${certificateBatchesTable.createdAt}, 'YYYY-MM')`.as("month"),
    count: sql<number>`sum((select count(*) from certificates where batch_id = ${certificateBatchesTable.id}))`.as("count"),
  }).from(certificateBatchesTable).groupBy(sql`to_char(${certificateBatchesTable.createdAt}, 'YYYY-MM')`);

  // Merge all months
  const allMonths = new Set([
    ...wsByMonth.map((r) => r.month),
    ...emailsByMonth.map((r) => r.month),
    ...certsByMonth.map((r) => r.month),
  ]);

  const wsMap = Object.fromEntries(wsByMonth.map((r) => [r.month, Number(r.count)]));
  const emMap = Object.fromEntries(emailsByMonth.map((r) => [r.month, Number(r.count)]));
  const crMap = Object.fromEntries(certsByMonth.map((r) => [r.month, Number(r.count)]));

  const monthly = Array.from(allMonths).sort().map((month) => ({
    month,
    workshops: wsMap[month] ?? 0,
    emailsSent: emMap[month] ?? 0,
    certificates: crMap[month] ?? 0,
  }));

  res.json({ monthly });
});

// ─── Operations Export ───────────────────────────────────────────────────────
router.get("/operations/export", async (req, res): Promise<void> => {
  const { academicYear, semester } = req.query as Record<string, string | undefined>;

  const workshopConds = [];
  if (academicYear) workshopConds.push(eq(workshopsTable.academicYear, academicYear));
  if (semester) workshopConds.push(eq(workshopsTable.semester, semester));

  let wsQ = db.select().from(workshopsTable).$dynamic();
  if (workshopConds.length) wsQ = wsQ.where(and(...workshopConds));
  const workshops = await wsQ.orderBy(workshopsTable.date);

  const certs = await db.select().from(certificatesTable);
  const emailLogs = await db.select().from(emailLogsTable).orderBy(desc(emailLogsTable.sentAt));

  const wb = XLSX.utils.book_new();

  // Workshops sheet
  const wsSheet = XLSX.utils.json_to_sheet(workshops.map((w) => ({
    ID: w.id,
    Title: w.title,
    Type: w.type,
    Date: w.date ?? "",
    Time: w.time ?? "",
    Location: w.location ?? "",
    Semester: w.semester,
    "Academic Year": w.academicYear,
    Status: w.status,
    Audience: w.audience ?? "",
    Presenters: (w.presenters ?? []).join(", "),
  })));
  XLSX.utils.book_append_sheet(wb, wsSheet, "Workshops");

  // Certificates sheet
  const certSheet = XLSX.utils.json_to_sheet(certs.map((c) => ({
    "Student ID": c.studentId,
    "Student Name": c.studentName,
    Email: c.email,
    College: c.college,
    GPA: c.gpa,
    "Credit Hours": c.creditHours,
    Status: c.status,
    "Sent At": c.sentAt ? new Date(c.sentAt).toISOString() : "",
  })));
  XLSX.utils.book_append_sheet(wb, certSheet, "Certificates");

  // Email Logs sheet
  const logSheet = XLSX.utils.json_to_sheet(emailLogs.slice(0, 1000).map((l) => ({
    "Recipient Email": l.recipientEmail,
    "Recipient Name": l.recipientName,
    Subject: l.subject,
    Status: l.status,
    "Sent At": new Date(l.sentAt).toISOString(),
    Error: l.errorMessage ?? "",
  })));
  XLSX.utils.book_append_sheet(wb, logSheet, "Email Logs");

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  const label = [academicYear, semester].filter(Boolean).join("_") || "all";
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="operations_report_${label}.xlsx"`);
  res.send(buf);
});

export default router;
