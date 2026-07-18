import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  workshopsTable, certificatesTable, emailLogsTable,
  certificateBatchesTable, feedbackResponsesTable,
} from "@workspace/db";
import { and, count, eq, sql, desc } from "drizzle-orm";
import * as XLSX from "xlsx";

const router: IRouter = Router();

async function computeImpact(filters: { academicYear?: string; semester?: string; campus?: string; audience?: string }) {
  const wsConds = [];
  if (filters.academicYear) wsConds.push(eq(workshopsTable.academicYear, filters.academicYear));
  if (filters.semester) wsConds.push(eq(workshopsTable.semester, filters.semester));
  if (filters.audience) wsConds.push(sql`${workshopsTable.audience} ilike ${`%${filters.audience}%`}`);
  if (filters.campus) wsConds.push(sql`${workshopsTable.location} ilike ${`%${filters.campus}%`}`);

  let wsQ = db.select().from(workshopsTable).$dynamic();
  if (wsConds.length) wsQ = wsQ.where(and(...wsConds));
  const workshops = await wsQ;

  // Counts by type
  const byType: Record<string, number> = {};
  for (const w of workshops) byType[w.type] = (byType[w.type] ?? 0) + 1;

  // Dean's List
  const [certStats] = await db.select({
    totalBatches: sql<number>`count(distinct ${certificateBatchesTable.id})`.as("tb"),
    totalCertificates: count(),
    totalSent: sql<number>`count(*) filter (where ${certificatesTable.status} = 'sent')`.as("ts"),
  }).from(certificatesTable).leftJoin(certificateBatchesTable, eq(certificatesTable.batchId, certificateBatchesTable.id));

  const totalCerts = Number(certStats?.totalCertificates ?? 0);
  const totalSent = Number(certStats?.totalSent ?? 0);

  // Feedback averages
  const responses = await db.select({ answers: feedbackResponsesTable.answers }).from(feedbackResponsesTable);
  let ratingSum = 0, ratingCount = 0;
  for (const r of responses) {
    const answers = r.answers as Array<{ questionId: number; value: unknown }>;
    for (const a of answers) {
      const v = Number(a.value);
      if (!isNaN(v) && v >= 1 && v <= 5) { ratingSum += v; ratingCount++; }
    }
  }

  // Per-semester breakdown
  const semesterMap: Record<string, {
    workshops: number; orientations: number; events: number; seminars: number;
    certificates: number; emailsSent: number; surveyResponses: number;
  }> = {};

  for (const w of workshops) {
    const key = `${w.semester}|${w.academicYear}`;
    if (!semesterMap[key]) semesterMap[key] = { workshops: 0, orientations: 0, events: 0, seminars: 0, certificates: 0, emailsSent: 0, surveyResponses: 0 };
    const e = semesterMap[key];
    if (w.type === "workshop") e.workshops++;
    else if (w.type === "orientation") e.orientations++;
    else if (w.type === "event") e.events++;
    else if (w.type === "seminar") e.seminars++;
  }

  // Certificates per semester (via batch)
  const batchCerts = await db.select({
    semester: certificateBatchesTable.semester,
    academicYear: certificateBatchesTable.academicYear,
    total: count(),
    sent: sql<number>`count(*) filter (where ${certificatesTable.status} = 'sent')`.as("sent"),
  }).from(certificatesTable)
    .innerJoin(certificateBatchesTable, eq(certificatesTable.batchId, certificateBatchesTable.id))
    .groupBy(certificateBatchesTable.semester, certificateBatchesTable.academicYear);

  for (const bc of batchCerts) {
    const key = `${bc.semester}|${bc.academicYear}`;
    if (!semesterMap[key]) semesterMap[key] = { workshops: 0, orientations: 0, events: 0, seminars: 0, certificates: 0, emailsSent: 0, surveyResponses: 0 };
    semesterMap[key].certificates += Number(bc.total);
    semesterMap[key].emailsSent += Number(bc.sent);
  }

  const bySemester = Object.entries(semesterMap).map(([key, v]) => {
    const [semester, academicYear] = key.split("|");
    return { semester, academicYear, ...v };
  }).sort((a, b) => `${a.academicYear}${a.semester}` < `${b.academicYear}${b.semester}` ? -1 : 1);

  return {
    totalWorkshops: byType["workshop"] ?? 0,
    totalOrientations: byType["orientation"] ?? 0,
    totalEvents: byType["event"] ?? 0,
    totalSeminars: byType["seminar"] ?? 0,
    totalStudentsReached: totalCerts,
    totalCampaigns: Number(certStats?.totalBatches ?? 0),
    totalCertificates: totalCerts,
    totalEmailed: totalSent,
    successRate: totalCerts > 0 ? Math.round((totalSent / totalCerts) * 100) : 0,
    averageSatisfaction: ratingCount > 0 ? Math.round((ratingSum / ratingCount) * 10) / 10 : null,
    totalSurveyResponses: responses.length,
    byType,
    bySemester,
  };
}

// ─── Impact Summary ───────────────────────────────────────────────────────────
router.get("/impact/summary", async (req, res): Promise<void> => {
  const { academicYear, semester, campus, audience } = req.query as Record<string, string | undefined>;
  const summary = await computeImpact({ academicYear, semester, campus, audience });
  res.json(summary);
});

// ─── Impact Timeline ──────────────────────────────────────────────────────────
router.get("/impact/timeline", async (req, res): Promise<void> => {
  const { academicYear } = req.query as Record<string, string | undefined>;
  const summary = await computeImpact({ academicYear });
  res.json(summary.bySemester);
});

// ─── Impact Export ────────────────────────────────────────────────────────────
router.get("/impact/export", async (req, res): Promise<void> => {
  const { academicYear } = req.query as Record<string, string | undefined>;
  const summary = await computeImpact({ academicYear });

  const wb = XLSX.utils.book_new();

  // Summary sheet
  const summarySheet = XLSX.utils.json_to_sheet([{
    "Total Workshops": summary.totalWorkshops,
    "Total Orientations": summary.totalOrientations,
    "Total Events": summary.totalEvents,
    "Total Seminars": summary.totalSeminars,
    "Total Students Reached": summary.totalStudentsReached,
    "Dean's List Campaigns": summary.totalCampaigns,
    "Certificates Generated": summary.totalCertificates,
    "Certificates Emailed": summary.totalEmailed,
    "Email Success Rate (%)": summary.successRate,
    "Average Satisfaction (1-5)": summary.averageSatisfaction ?? "N/A",
    "Survey Responses": summary.totalSurveyResponses,
  }]);
  XLSX.utils.book_append_sheet(wb, summarySheet, "Impact Summary");

  // Timeline sheet
  const timelineSheet = XLSX.utils.json_to_sheet(summary.bySemester.map((row) => ({
    Semester: row.semester,
    "Academic Year": row.academicYear,
    Workshops: row.workshops,
    Orientations: row.orientations,
    Events: row.events,
    Seminars: row.seminars,
    Certificates: row.certificates,
    "Emails Sent": row.emailsSent,
    "Survey Responses": row.surveyResponses,
  })));
  XLSX.utils.book_append_sheet(wb, timelineSheet, "Timeline by Semester");

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  const label = academicYear ?? "all";
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="impact_report_${label}.xlsx"`);
  res.send(buf);
});

export default router;
