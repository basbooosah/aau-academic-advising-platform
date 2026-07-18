import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const certificateBatchesTable = pgTable("certificate_batches", {
  id: serial("id").primaryKey(),
  batchName: text("batch_name").notNull(),
  semester: text("semester").notNull(),
  academicYear: text("academic_year").notNull(),
  status: text("status").notNull().default("processing"), // processing, ready, sending, completed, failed
  templatePath: text("template_path"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCertificateBatchSchema = createInsertSchema(certificateBatchesTable).omit({
  id: true,
  createdAt: true,
});
export type InsertCertificateBatch = z.infer<typeof insertCertificateBatchSchema>;
export type CertificateBatch = typeof certificateBatchesTable.$inferSelect;
