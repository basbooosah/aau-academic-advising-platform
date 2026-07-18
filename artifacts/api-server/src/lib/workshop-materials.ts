import type { Workshop } from "@workspace/db";

function formatDate(d: string | null | undefined): string {
  if (!d) return "TBD";
  try {
    return new Date(d).toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  } catch {
    return d;
  }
}

function typeLabel(type: string): string {
  const labels: Record<string, string> = {
    workshop: "Workshop",
    orientation: "Orientation Session",
    event: "Academic Event",
    seminar: "Seminar",
  };
  return labels[type] ?? "Event";
}

export function generateEmailInvitation(w: Workshop): string {
  const presenterList = (w.presenters ?? []).join(", ") || "Our Academic Advising Team";
  return `Dear Student,

We are pleased to invite you to join us for the upcoming ${typeLabel(w.type)}:

**${w.title}**

Date: ${formatDate(w.date)}
Time: ${w.time ?? "TBD"}
Location: ${w.location ?? "To Be Announced"}
${w.teamsLink ? `Teams Link: ${w.teamsLink}` : ""}
${w.registrationLink ? `Registration: ${w.registrationLink}` : ""}

${w.description ? `About this ${typeLabel(w.type)}:\n${w.description}\n` : ""}Presenter(s): ${presenterList}
Target Audience: ${w.audience ?? "All Students"}

Your academic success is our priority, and this session has been specially designed to support your learning journey at Arab Open University.

We look forward to seeing you there.

Warm regards,
Academic Advising Unit
Arab Open University`;
}

export function generateReminderEmail(w: Workshop): string {
  return `Dear Student,

This is a friendly reminder about our upcoming ${typeLabel(w.type)}:

**${w.title}**

Date: ${formatDate(w.date)}
Time: ${w.time ?? "TBD"}
Location: ${w.location ?? "To Be Announced"}
${w.teamsLink ? `Join Online: ${w.teamsLink}` : ""}

We hope to see you there. Your participation makes a difference!

Best regards,
Academic Advising Unit
Arab Open University`;
}

export function generateWhatsAppText(w: Workshop): string {
  const presenterList = (w.presenters ?? []).join(" & ") || "our Academic Advisors";
  return `📢 *${typeLabel(w.type).toUpperCase()} INVITATION*

*${w.title}*

📅 *Date:* ${formatDate(w.date)}
🕐 *Time:* ${w.time ?? "TBD"}
📍 *Location:* ${w.location ?? "TBA"}${w.teamsLink ? `\n🔗 *Join Online:* ${w.teamsLink}` : ""}${w.registrationLink ? `\n📝 *Register:* ${w.registrationLink}` : ""}

${w.description ? `ℹ️ ${w.description}\n` : ""}👥 *Audience:* ${w.audience ?? "All Students"}
🎤 *Presenter(s):* ${presenterList}
📚 *Semester:* ${w.semester} | ${w.academicYear}

Academic Advising Unit — Arab Open University`;
}

export function generateSocialMediaCaption(w: Workshop): string {
  const presenterList = (w.presenters ?? []).join(" | ") || "Academic Advising Team";
  return `Join us for our upcoming ${typeLabel(w.type)}!

"${w.title}"

${formatDate(w.date)} | ${w.time ?? "TBD"}
${w.location ? `${w.location}` : ""}${w.teamsLink ? ` | Online via Teams` : ""}

${w.description ? `${w.description}\n\n` : ""}Presented by: ${presenterList}
${w.registrationLink ? `Register now: ${w.registrationLink}` : ""}

#ArabOpenUniversity #AOU #AcademicAdvising #${w.type.charAt(0).toUpperCase() + w.type.slice(1)} #AcademicExcellence #${w.semester.replace(/\s/g, "")}`;
}

export function generateFlyerText(w: Workshop): string {
  const presenterList = (w.presenters ?? []).join("\n") || "Academic Advising Team";
  return `════════════════════════════════════════
     ARAB OPEN UNIVERSITY
     Academic Advising Unit
════════════════════════════════════════

       ${typeLabel(w.type).toUpperCase()}

  "${w.title}"

────────────────────────────────────────
  DATE:     ${formatDate(w.date)}
  TIME:     ${w.time ?? "TBD"}
  LOCATION: ${w.location ?? "To Be Announced"}
${w.teamsLink ? `  ONLINE:   ${w.teamsLink}\n` : ""}${w.registrationLink ? `  REGISTER: ${w.registrationLink}\n` : ""}────────────────────────────────────────

${w.description ? `  ${w.description.replace(/\n/g, "\n  ")}\n\n` : ""}  TARGET AUDIENCE: ${w.audience ?? "All Students"}

  PRESENTER(S):
  ${presenterList.replace(/\n/g, "\n  ")}

  Semester: ${w.semester} | ${w.academicYear}

════════════════════════════════════════
  For inquiries: Academic Advising Unit
  Arab Open University
════════════════════════════════════════`;
}
