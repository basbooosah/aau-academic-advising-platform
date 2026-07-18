import { readFileSync, writeFileSync, existsSync } from "fs";
import path from "path";
import PizZip from "pizzip";
import Docxtemplater from "docxtemplater";
import { CERTS_DIR } from "./files.js";
import type { StudentRow } from "./excel.js";

/**
 * Fill a Word template (.docx) with student data and save it.
 * Template placeholders use {{variableName}} syntax.
 */
export function generateCertificate(
  templatePath: string,
  student: StudentRow,
  batchId: number,
): string {
  const templateBuf = readFileSync(templatePath);
  const zip = new PizZip(templateBuf);

  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
  });

  const now = new Date();
  doc.render({
    studentId: student.studentId,
    studentName: student.studentName,
    studentname: student.studentName,
    student_name: student.studentName,
    email: student.email,
    college: student.college,
    gpa: student.gpa.toFixed(2),
    creditHours: student.creditHours,
    credit_hours: student.creditHours,
    semester: student.semester || "",
    academicYear: student.academicYear || "",
    academic_year: student.academicYear || "",
    date: now.toLocaleDateString("en-GB"),
    year: now.getFullYear(),
  });

  const buf = doc.getZip().generate({ type: "nodebuffer", compression: "DEFLATE" });
  const safe = student.studentId.replace(/[^a-zA-Z0-9]/g, "_");
  const filename = `cert_batch${batchId}_${safe}.docx`;
  const outPath = path.join(CERTS_DIR, filename);
  writeFileSync(outPath, buf);
  return outPath;
}

/**
 * Build a plain-text certificate (fallback when no template is uploaded).
 * Returns the path to the generated text file.
 */
export function generatePlainCertificate(student: StudentRow, batchId: number): string {
  const now = new Date();
  const content = `DEAN'S LIST CERTIFICATE
Arab Open University
Academic Year: ${student.academicYear || "N/A"}
Semester: ${student.semester || "N/A"}

This is to certify that

${student.studentName.toUpperCase()}
Student ID: ${student.studentId}
College: ${student.college}
GPA: ${student.gpa.toFixed(2)}
Completed Credit Hours: ${student.creditHours}

has been placed on the Dean's List in recognition of outstanding academic achievement.

Issued on: ${now.toLocaleDateString("en-GB")}`;

  const safe = student.studentId.replace(/[^a-zA-Z0-9]/g, "_");
  const filename = `cert_batch${batchId}_${safe}.txt`;
  const outPath = path.join(CERTS_DIR, filename);
  writeFileSync(outPath, content, "utf-8");
  return outPath;
}
