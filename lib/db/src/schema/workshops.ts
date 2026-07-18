import { pgTable, text, serial, timestamp, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const workshopsTable = pgTable("workshops", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  type: text("type").notNull(), // workshop, orientation, event, seminar
  description: text("description"),
  audience: text("audience"),
  presenters: text("presenters").array().notNull().default([]),
  date: date("date", { mode: "string" }),
  time: text("time"),
  location: text("location"),
  teamsLink: text("teams_link"),
  registrationLink: text("registration_link"),
  semester: text("semester").notNull(),
  academicYear: text("academic_year").notNull(),
  status: text("status").notNull().default("draft"), // draft, published, completed, cancelled
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertWorkshopSchema = createInsertSchema(workshopsTable).omit({ id: true, createdAt: true });
export type InsertWorkshop = z.infer<typeof insertWorkshopSchema>;
export type Workshop = typeof workshopsTable.$inferSelect;
