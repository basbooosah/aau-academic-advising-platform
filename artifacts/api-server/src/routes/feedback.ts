import { Router, type IRouter } from "express";
import { randomUUID } from "crypto";
import QRCode from "qrcode";
import { db } from "@workspace/db";
import {
  feedbackSurveysTable, feedbackResponsesTable, workshopsTable,
} from "@workspace/db";
import { eq, count, and } from "drizzle-orm";

const router: IRouter = Router();

function getSurveyUrl(token: string, req: { headers: { host?: string } }): string {
  const proto = process.env.NODE_ENV === "production" ? "https" : "http";
  const host = req.headers.host ?? "localhost";
  return `${proto}://${host}/s/${token}`;
}

async function enrichSurvey(survey: typeof feedbackSurveysTable.$inferSelect, req: { headers: { host?: string } }) {
  const [workshop] = survey.workshopId
    ? await db.select({ title: workshopsTable.title }).from(workshopsTable).where(eq(workshopsTable.id, survey.workshopId!))
    : [];
  const [rc] = await db.select({ total: count() }).from(feedbackResponsesTable).where(eq(feedbackResponsesTable.surveyId, survey.id));
  return {
    id: survey.id,
    workshopId: survey.workshopId,
    workshopTitle: workshop?.title ?? null,
    title: survey.title,
    description: survey.description,
    isActive: survey.isActive,
    publicToken: survey.publicToken,
    questions: survey.questions as unknown[],
    createdAt: survey.createdAt,
    responseCount: Number(rc?.total ?? 0),
  };
}

// ─── List surveys ─────────────────────────────────────────────────────────────
router.get("/surveys", async (req, res): Promise<void> => {
  const { workshopId } = req.query as Record<string, string | undefined>;
  let q = db.select().from(feedbackSurveysTable).$dynamic();
  if (workshopId) q = q.where(eq(feedbackSurveysTable.workshopId, parseInt(workshopId, 10)));
  const surveys = await q.orderBy(feedbackSurveysTable.createdAt);
  const enriched = await Promise.all(surveys.map((s) => enrichSurvey(s, req)));
  res.json(enriched);
});

// ─── Create survey for a workshop ────────────────────────────────────────────
router.post("/workshops/:workshopId/surveys", async (req, res): Promise<void> => {
  const workshopId = parseInt(req.params.workshopId, 10);
  const { title, description, questions } = req.body as { title: string; description?: string; questions?: unknown[] };

  if (!title) { res.status(400).json({ error: "title is required" }); return; }

  const defaultQuestions = questions ?? [
    { id: 1, text: "How would you rate the overall session?", type: "scale", required: true },
    { id: 2, text: "Was the content relevant and useful to you?", type: "scale", required: true },
    { id: 3, text: "How would you rate the presenter(s)?", type: "scale", required: true },
    { id: 4, text: "Would you recommend this session to others?", type: "yesno", required: false },
    { id: 5, text: "What did you find most valuable about this session?", type: "text", required: false },
    { id: 6, text: "Do you have any suggestions for improvement?", type: "text", required: false },
  ];

  const [survey] = await db.insert(feedbackSurveysTable).values({
    workshopId,
    title,
    description: description ?? null,
    isActive: true,
    publicToken: randomUUID(),
    questions: defaultQuestions,
  }).returning();

  res.status(201).json(await enrichSurvey(survey, req));
});

// ─── Get survey ───────────────────────────────────────────────────────────────
router.get("/surveys/:surveyId", async (req, res): Promise<void> => {
  const surveyId = parseInt(req.params.surveyId, 10);
  const [survey] = await db.select().from(feedbackSurveysTable).where(eq(feedbackSurveysTable.id, surveyId));
  if (!survey) { res.status(404).json({ error: "Survey not found" }); return; }
  res.json(await enrichSurvey(survey, req));
});

// ─── Update survey ────────────────────────────────────────────────────────────
router.put("/surveys/:surveyId", async (req, res): Promise<void> => {
  const surveyId = parseInt(req.params.surveyId, 10);
  const { title, description, isActive, questions } = req.body as {
    title?: string; description?: string; isActive?: boolean; questions?: unknown[];
  };

  const updateData: Record<string, unknown> = {};
  if (title !== undefined) updateData.title = title;
  if (description !== undefined) updateData.description = description;
  if (isActive !== undefined) updateData.isActive = isActive;
  if (questions !== undefined) updateData.questions = questions;

  const [survey] = await db.update(feedbackSurveysTable).set(updateData).where(eq(feedbackSurveysTable.id, surveyId)).returning();
  if (!survey) { res.status(404).json({ error: "Survey not found" }); return; }
  res.json(await enrichSurvey(survey, req));
});

// ─── Delete survey ────────────────────────────────────────────────────────────
router.delete("/surveys/:surveyId", async (req, res): Promise<void> => {
  const surveyId = parseInt(req.params.surveyId, 10);
  const [deleted] = await db.delete(feedbackSurveysTable).where(eq(feedbackSurveysTable.id, surveyId)).returning();
  if (!deleted) { res.status(404).json({ error: "Survey not found" }); return; }
  res.sendStatus(204);
});

// ─── QR Code ──────────────────────────────────────────────────────────────────
router.get("/surveys/:surveyId/qr", async (req, res): Promise<void> => {
  const surveyId = parseInt(req.params.surveyId, 10);
  const [survey] = await db.select().from(feedbackSurveysTable).where(eq(feedbackSurveysTable.id, surveyId));
  if (!survey) { res.status(404).json({ error: "Survey not found" }); return; }

  const shareableLink = getSurveyUrl(survey.publicToken, req);
  const qrDataUrl = await QRCode.toDataURL(shareableLink, { width: 300, margin: 2 });

  res.json({ surveyId, qrDataUrl, shareableLink });
});

// ─── Analytics ────────────────────────────────────────────────────────────────
router.get("/surveys/:surveyId/analytics", async (req, res): Promise<void> => {
  const surveyId = parseInt(req.params.surveyId, 10);
  const [survey] = await db.select().from(feedbackSurveysTable).where(eq(feedbackSurveysTable.id, surveyId));
  if (!survey) { res.status(404).json({ error: "Survey not found" }); return; }

  const responses = await db.select().from(feedbackResponsesTable).where(eq(feedbackResponsesTable.surveyId, surveyId)).orderBy(feedbackResponsesTable.submittedAt);
  const questions = survey.questions as Array<{ id: number; text: string; type: string }>;

  // Per-question analytics
  const qAnalytics = questions.map((q) => {
    const answers = responses
      .map((r) => (r.answers as Array<{ questionId: number; value: unknown }>).find((a) => a.questionId === q.id))
      .filter(Boolean) as Array<{ questionId: number; value: unknown }>;

    if (q.type === "scale") {
      const ratings = answers.map((a) => Number(a.value)).filter((v) => !isNaN(v) && v >= 1 && v <= 5);
      const dist: Record<string, number> = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
      for (const r of ratings) dist[String(r)] = (dist[String(r)] ?? 0) + 1;
      return {
        questionId: q.id,
        text: q.text,
        type: q.type,
        responseCount: ratings.length,
        averageRating: ratings.length > 0 ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10 : null,
        distribution: dist,
        textResponses: null,
      };
    } else if (q.type === "yesno") {
      const vals = answers.map((a) => String(a.value).toLowerCase());
      const dist = { yes: vals.filter((v) => v === "true" || v === "yes").length, no: vals.filter((v) => v === "false" || v === "no").length };
      return { questionId: q.id, text: q.text, type: q.type, responseCount: answers.length, averageRating: null, distribution: dist, textResponses: null };
    } else {
      const texts = answers.map((a) => String(a.value)).filter((v) => v && v !== "undefined" && v !== "null");
      return { questionId: q.id, text: q.text, type: q.type, responseCount: texts.length, averageRating: null, distribution: null, textResponses: texts };
    }
  });

  // Overall average satisfaction (scale questions only)
  const scaleQ = qAnalytics.filter((q) => q.type === "scale" && q.averageRating !== null);
  const overallAvg = scaleQ.length > 0
    ? Math.round((scaleQ.reduce((s, q) => s + (q.averageRating ?? 0), 0) / scaleQ.length) * 10) / 10
    : null;

  res.json({
    surveyId,
    totalResponses: responses.length,
    averageSatisfaction: overallAvg,
    responseRate: null, // no way to know total attendees without extra data
    questions: qAnalytics,
    recentResponses: responses.slice(-10).reverse().map((r) => ({
      id: r.id,
      respondentName: r.respondentName,
      submittedAt: r.submittedAt,
    })),
  });
});

// ─── Public: Get survey by token ──────────────────────────────────────────────
router.get("/public/surveys/:token", async (req, res): Promise<void> => {
  const [survey] = await db.select().from(feedbackSurveysTable).where(eq(feedbackSurveysTable.publicToken, req.params.token));
  if (!survey || !survey.isActive) { res.status(404).json({ error: "Survey not found or no longer active" }); return; }

  const [workshop] = survey.workshopId
    ? await db.select({ title: workshopsTable.title }).from(workshopsTable).where(eq(workshopsTable.id, survey.workshopId!))
    : [];

  res.json({
    id: survey.id,
    title: survey.title,
    description: survey.description,
    workshopTitle: workshop?.title ?? null,
    questions: survey.questions,
  });
});

// ─── Public: Submit response ──────────────────────────────────────────────────
router.post("/public/surveys/:token/responses", async (req, res): Promise<void> => {
  const [survey] = await db.select().from(feedbackSurveysTable).where(eq(feedbackSurveysTable.publicToken, req.params.token));
  if (!survey || !survey.isActive) { res.status(404).json({ error: "Survey not found or no longer active" }); return; }

  const { respondentName, respondentId, answers } = req.body as {
    respondentName?: string; respondentId?: string; answers: Array<{ questionId: number; value: unknown }>;
  };

  if (!answers || !Array.isArray(answers)) { res.status(400).json({ error: "answers array is required" }); return; }

  await db.insert(feedbackResponsesTable).values({
    surveyId: survey.id,
    respondentName: respondentName ?? null,
    respondentId: respondentId ?? null,
    answers,
  });

  res.status(201).json({ success: true, message: "Thank you for your feedback!" });
});

export default router;
