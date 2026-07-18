import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { workshopsTable, workshopMaterialsTable } from "@workspace/db";
import { eq, and, desc, count, sql } from "drizzle-orm";
import {
  GetWorkshopParams,
  UpdateWorkshopParams,
  DeleteWorkshopParams,
  GetWorkshopMaterialsParams,
  GenerateWorkshopMaterialsParams,
  ListWorkshopsQueryParams,
  CreateWorkshopBody,
  UpdateWorkshopBody,
} from "@workspace/api-zod";
import {
  generateEmailInvitation,
  generateReminderEmail,
  generateWhatsAppText,
  generateSocialMediaCaption,
  generateFlyerText,
} from "../lib/workshop-materials.js";

const router: IRouter = Router();

// ─── List workshops ──────────────────────────────────────────────────────────
router.get("/workshops", async (req, res): Promise<void> => {
  const qp = ListWorkshopsQueryParams.safeParse(req.query);
  if (!qp.success) {
    res.status(400).json({ error: qp.error.message });
    return;
  }

  const conditions = [];
  if (qp.data.semester) conditions.push(eq(workshopsTable.semester, qp.data.semester));
  if (qp.data.academicYear) conditions.push(eq(workshopsTable.academicYear, qp.data.academicYear));
  if (qp.data.type) conditions.push(eq(workshopsTable.type, qp.data.type));

  let query = db.select().from(workshopsTable).$dynamic();
  if (conditions.length) query = query.where(and(...conditions));
  const workshops = await query.orderBy(desc(workshopsTable.createdAt));

  // Check which have materials
  const withMaterials = await db.select({ workshopId: workshopMaterialsTable.workshopId }).from(workshopMaterialsTable);
  const hasMatSet = new Set(withMaterials.map((m) => m.workshopId));

  res.json(
    workshops.map((w) => ({
      id: w.id,
      title: w.title,
      type: w.type,
      description: w.description,
      audience: w.audience,
      presenters: w.presenters ?? [],
      date: w.date,
      time: w.time,
      location: w.location,
      teamsLink: w.teamsLink,
      registrationLink: w.registrationLink,
      semester: w.semester,
      academicYear: w.academicYear,
      status: w.status,
      createdAt: w.createdAt,
      hasMaterials: hasMatSet.has(w.id),
    }))
  );
});

// ─── Workshop stats ──────────────────────────────────────────────────────────
// Note: must be before /:workshopId to avoid routing conflict
router.get("/workshops/stats", async (_req, res): Promise<void> => {
  const workshops = await db.select().from(workshopsTable);

  const byType: Record<string, number> = {};
  for (const w of workshops) {
    byType[w.type] = (byType[w.type] ?? 0) + 1;
  }

  const bySemesterMap: Record<string, number> = {};
  for (const w of workshops) {
    const key = `${w.semester}|${w.academicYear}`;
    bySemesterMap[key] = (bySemesterMap[key] ?? 0) + 1;
  }
  const bySemester = Object.entries(bySemesterMap).map(([key, c]) => {
    const [semester, academicYear] = key.split("|");
    return { semester, academicYear, count: c };
  });

  const now = new Date().toISOString().split("T")[0];
  const upcomingCount = workshops.filter((w) => w.date && w.date >= now && w.status !== "cancelled").length;
  const completedCount = workshops.filter((w) => w.status === "completed").length;

  res.json({
    totalWorkshops: workshops.length,
    byType,
    bySemester,
    upcomingCount,
    completedCount,
  });
});

// ─── Create workshop ─────────────────────────────────────────────────────────
router.post("/workshops", async (req, res): Promise<void> => {
  const body = CreateWorkshopBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [workshop] = await db
    .insert(workshopsTable)
    .values({
      title: body.data.title,
      type: body.data.type,
      description: body.data.description ?? null,
      audience: body.data.audience ?? null,
      presenters: body.data.presenters ?? [],
      date: body.data.date ? String(body.data.date) : null,
      time: body.data.time ?? null,
      location: body.data.location ?? null,
      teamsLink: body.data.teamsLink ?? null,
      registrationLink: body.data.registrationLink ?? null,
      semester: body.data.semester,
      academicYear: body.data.academicYear,
      status: "draft",
    })
    .returning();

  res.status(201).json({
    id: workshop.id,
    title: workshop.title,
    type: workshop.type,
    description: workshop.description,
    audience: workshop.audience,
    presenters: workshop.presenters ?? [],
    date: workshop.date,
    time: workshop.time,
    location: workshop.location,
    teamsLink: workshop.teamsLink,
    registrationLink: workshop.registrationLink,
    semester: workshop.semester,
    academicYear: workshop.academicYear,
    status: workshop.status,
    createdAt: workshop.createdAt,
    hasMaterials: false,
  });
});

// ─── Get workshop ─────────────────────────────────────────────────────────────
router.get("/workshops/:workshopId", async (req, res): Promise<void> => {
  const params = GetWorkshopParams.safeParse({ workshopId: req.params.workshopId });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [workshop] = await db
    .select()
    .from(workshopsTable)
    .where(eq(workshopsTable.id, params.data.workshopId));

  if (!workshop) {
    res.status(404).json({ error: "Workshop not found" });
    return;
  }

  const [materials] = await db
    .select()
    .from(workshopMaterialsTable)
    .where(eq(workshopMaterialsTable.workshopId, workshop.id));

  res.json({
    id: workshop.id,
    title: workshop.title,
    type: workshop.type,
    description: workshop.description,
    audience: workshop.audience,
    presenters: workshop.presenters ?? [],
    date: workshop.date,
    time: workshop.time,
    location: workshop.location,
    teamsLink: workshop.teamsLink,
    registrationLink: workshop.registrationLink,
    semester: workshop.semester,
    academicYear: workshop.academicYear,
    status: workshop.status,
    createdAt: workshop.createdAt,
    hasMaterials: !!materials,
    materials: materials
      ? {
          workshopId: materials.workshopId,
          emailInvitation: materials.emailInvitation,
          reminderEmail: materials.reminderEmail,
          whatsappText: materials.whatsappText,
          socialMediaCaption: materials.socialMediaCaption,
          flyerText: materials.flyerText,
          generatedAt: materials.generatedAt,
        }
      : undefined,
  });
});

// ─── Update workshop ──────────────────────────────────────────────────────────
router.put("/workshops/:workshopId", async (req, res): Promise<void> => {
  const params = UpdateWorkshopParams.safeParse({ workshopId: req.params.workshopId });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateWorkshopBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  const d = body.data;
  if (d.title !== undefined) updateData["title"] = d.title;
  if (d.type !== undefined) updateData["type"] = d.type;
  if (d.description !== undefined) updateData["description"] = d.description;
  if (d.audience !== undefined) updateData["audience"] = d.audience;
  if (d.presenters !== undefined) updateData["presenters"] = d.presenters;
  if (d.date !== undefined) updateData["date"] = d.date;
  if (d.time !== undefined) updateData["time"] = d.time;
  if (d.location !== undefined) updateData["location"] = d.location;
  if (d.teamsLink !== undefined) updateData["teamsLink"] = d.teamsLink;
  if (d.registrationLink !== undefined) updateData["registrationLink"] = d.registrationLink;
  if (d.semester !== undefined) updateData["semester"] = d.semester;
  if (d.academicYear !== undefined) updateData["academicYear"] = d.academicYear;
  if (d.status !== undefined) updateData["status"] = d.status;

  const [workshop] = await db
    .update(workshopsTable)
    .set(updateData)
    .where(eq(workshopsTable.id, params.data.workshopId))
    .returning();

  if (!workshop) {
    res.status(404).json({ error: "Workshop not found" });
    return;
  }

  const [materials] = await db
    .select()
    .from(workshopMaterialsTable)
    .where(eq(workshopMaterialsTable.workshopId, workshop.id));

  res.json({
    id: workshop.id,
    title: workshop.title,
    type: workshop.type,
    description: workshop.description,
    audience: workshop.audience,
    presenters: workshop.presenters ?? [],
    date: workshop.date,
    time: workshop.time,
    location: workshop.location,
    teamsLink: workshop.teamsLink,
    registrationLink: workshop.registrationLink,
    semester: workshop.semester,
    academicYear: workshop.academicYear,
    status: workshop.status,
    createdAt: workshop.createdAt,
    hasMaterials: !!materials,
  });
});

// ─── Delete workshop ──────────────────────────────────────────────────────────
router.delete("/workshops/:workshopId", async (req, res): Promise<void> => {
  const params = DeleteWorkshopParams.safeParse({ workshopId: req.params.workshopId });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(workshopsTable)
    .where(eq(workshopsTable.id, params.data.workshopId))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Workshop not found" });
    return;
  }

  res.sendStatus(204);
});

// ─── Get workshop materials ───────────────────────────────────────────────────
router.get("/workshops/:workshopId/materials", async (req, res): Promise<void> => {
  const params = GetWorkshopMaterialsParams.safeParse({ workshopId: req.params.workshopId });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [materials] = await db
    .select()
    .from(workshopMaterialsTable)
    .where(eq(workshopMaterialsTable.workshopId, params.data.workshopId));

  if (!materials) {
    res.json({ workshopId: params.data.workshopId });
    return;
  }

  res.json({
    workshopId: materials.workshopId,
    emailInvitation: materials.emailInvitation,
    reminderEmail: materials.reminderEmail,
    whatsappText: materials.whatsappText,
    socialMediaCaption: materials.socialMediaCaption,
    flyerText: materials.flyerText,
    generatedAt: materials.generatedAt,
  });
});

// ─── Generate workshop materials ──────────────────────────────────────────────
router.post("/workshops/:workshopId/materials", async (req, res): Promise<void> => {
  const params = GenerateWorkshopMaterialsParams.safeParse({ workshopId: req.params.workshopId });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [workshop] = await db
    .select()
    .from(workshopsTable)
    .where(eq(workshopsTable.id, params.data.workshopId));

  if (!workshop) {
    res.status(404).json({ error: "Workshop not found" });
    return;
  }

  const generated = {
    workshopId: workshop.id,
    emailInvitation: generateEmailInvitation(workshop),
    reminderEmail: generateReminderEmail(workshop),
    whatsappText: generateWhatsAppText(workshop),
    socialMediaCaption: generateSocialMediaCaption(workshop),
    flyerText: generateFlyerText(workshop),
    generatedAt: new Date(),
  };

  await db
    .insert(workshopMaterialsTable)
    .values(generated)
    .onConflictDoUpdate({
      target: workshopMaterialsTable.workshopId,
      set: {
        emailInvitation: generated.emailInvitation,
        reminderEmail: generated.reminderEmail,
        whatsappText: generated.whatsappText,
        socialMediaCaption: generated.socialMediaCaption,
        flyerText: generated.flyerText,
        generatedAt: generated.generatedAt,
      },
    });

  res.json({
    workshopId: generated.workshopId,
    emailInvitation: generated.emailInvitation,
    reminderEmail: generated.reminderEmail,
    whatsappText: generated.whatsappText,
    socialMediaCaption: generated.socialMediaCaption,
    flyerText: generated.flyerText,
    generatedAt: generated.generatedAt,
  });
});

export default router;
