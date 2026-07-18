import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { certificateBatchesTable } from "./certificate-batches";

export const certificatesTable = pgTable("certificates", {
  id: serial("id").primaryKey(),
  batchId: integer("batch_id").notNull().references(() => certificateBatchesTable.id, { onDelete: "cascade" }),
  studentId: text("student_id").notNull(),
  studentName: text("student_name").notNull(),
  email: text("email").notNull(),
  college: text("college").notNull(),
  gpa: real("gpa").notNull(),
  creditHours: integer("credit_hours").notNull(),
  semester: text("semester"),
  academicYear: text("academic_year"),
  status: text("status").notNull().default("pending"), // pending, sent, failed
  certificatePath: text("certificate_path"),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  errorMessage: text("error_message"),
});

export const insertCertificateSchema = createInsertSchema(certificatesTable).omit({ id: true });
export type InsertCertificate = z.infer<typeof insertCertificateSchema>;
export type Certificate = typeof certificatesTable.$inferSelect;
