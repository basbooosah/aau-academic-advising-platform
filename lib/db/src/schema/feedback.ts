import { pgTable, text, serial, timestamp, integer, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { workshopsTable } from "./workshops";

export const feedbackSurveysTable = pgTable("feedback_surveys", {
  id: serial("id").primaryKey(),
  workshopId: integer("workshop_id").references(() => workshopsTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  publicToken: text("public_token").notNull().unique(),
  questions: jsonb("questions").notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const feedbackResponsesTable = pgTable("feedback_responses", {
  id: serial("id").primaryKey(),
  surveyId: integer("survey_id").notNull().references(() => feedbackSurveysTable.id, { onDelete: "cascade" }),
  respondentName: text("respondent_name"),
  respondentId: text("respondent_id"),
  answers: jsonb("answers").notNull().default([]),
  submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertFeedbackSurveySchema = createInsertSchema(feedbackSurveysTable).omit({ id: true, createdAt: true });
export const insertFeedbackResponseSchema = createInsertSchema(feedbackResponsesTable).omit({ id: true, submittedAt: true });

export type FeedbackSurvey = typeof feedbackSurveysTable.$inferSelect;
export type FeedbackResponse = typeof feedbackResponsesTable.$inferSelect;
export type InsertFeedbackSurvey = z.infer<typeof insertFeedbackSurveySchema>;
export type InsertFeedbackResponse = z.infer<typeof insertFeedbackResponseSchema>;
