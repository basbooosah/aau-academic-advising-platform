import { mkdirSync } from "fs";
import path from "path";

// Base directory for uploaded and generated files
export const UPLOADS_DIR = path.join(process.cwd(), "data", "uploads");
export const CERTS_DIR = path.join(process.cwd(), "data", "certificates");

// Ensure data directories exist on startup
export function ensureDataDirs() {
  mkdirSync(UPLOADS_DIR, { recursive: true });
  mkdirSync(CERTS_DIR, { recursive: true });
}
