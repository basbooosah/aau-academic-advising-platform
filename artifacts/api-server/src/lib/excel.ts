import * as XLSX from "xlsx";
import { readFileSync } from "fs";

export interface StudentRow {
  studentId: string;
  studentName: string;
  email: string;
  college: string;
  gpa: number;
  creditHours: number;
  semester?: string;
  academicYear?: string;
  [key: string]: unknown;
}

/**
 * Parse an Excel file and return an array of student rows.
 * Supports flexible column naming (case-insensitive, with common aliases).
 */
export function parseExcelFile(filePath: string): StudentRow[] {
  const buf = readFileSync(filePath);
  const workbook = XLSX.read(buf, { type: "buffer" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });

  return rows.map((row, idx) => {
    const get = (...keys: string[]): string => {
      for (const k of keys) {
        const found = Object.keys(row).find((rk) => rk.toLowerCase().replace(/[\s_-]/g, "") === k.toLowerCase());
        if (found && row[found] !== "" && row[found] != null) return String(row[found]).trim();
      }
      return "";
    };

    const getNum = (...keys: string[]): number => {
      const v = get(...keys);
      const n = parseFloat(v);
      return isNaN(n) ? 0 : n;
    };

    const studentId = get("studentid", "id", "sid", "studentnumber", "studentno");
    const studentName = get("studentname", "name", "fullname", "student");
    const email = get("email", "emailaddress", "universityemail", "mail");
    const college = get("college", "faculty", "department", "dept");
    const gpa = getNum("gpa", "grade", "cgpa");
    const creditHours = Math.round(getNum("credithours", "credits", "hours", "creditshours"));
    const semester = get("semester");
    const academicYear = get("academicyear", "year");

    if (!studentName && !email) {
      throw new Error(`Row ${idx + 2}: Could not find student name or email column. Check column headers.`);
    }

    return { studentId: studentId || `STU${String(idx + 1).padStart(4, "0")}`, studentName, email, college, gpa, creditHours, semester, academicYear };
  }).filter((r) => r.studentName || r.email);
}
