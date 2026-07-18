import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { workshopsTable } from "./workshops";

export const workshopMaterialsTable = pgTable("workshop_materials", {
  id: serial("id").primaryKey(),
  workshopId: integer("workshop_id").notNull().references(() => workshopsTable.id, { onDelete: "cascade" }).unique(),
  emailInvitation: text("email_invitation"),
  reminderEmail: text("reminder_email"),
  whatsappText: text("whatsapp_text"),
  socialMediaCaption: text("social_media_caption"),
  flyerText: text("flyer_text"),
  generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertWorkshopMaterialsSchema = createInsertSchema(workshopMaterialsTable).omit({ id: true });
export type InsertWorkshopMaterials = z.infer<typeof insertWorkshopMaterialsSchema>;
export type WorkshopMaterials = typeof workshopMaterialsTable.$inferSelect;
