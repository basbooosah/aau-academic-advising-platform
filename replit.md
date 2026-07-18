# AAU Management Platform

Internal management platform for the Academic Advising Unit at Arab Open University. Centralizes certificate generation, bulk email delivery, and event/workshop management.

## Run & Operate

- `pnpm --filter @workspace/aau-platform run dev` — run the frontend (Vite, PORT env)
- `pnpm --filter @workspace/api-server run dev` — run the API server (PORT env)
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm run typecheck` — full typecheck across all packages
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite 7 + Tailwind CSS v4 + shadcn/ui
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod v3, `drizzle-zod`
- API codegen: Orval (from OpenAPI spec → React Query hooks + Zod schemas)
- File processing: `xlsx` (Excel), `docxtemplater` + `pizzip` (Word templates)
- Email: `nodemailer` (SMTP, configured in Settings)
- Build: esbuild (CJS bundle for API)
- PWA: `manifest.json` + service worker

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle table definitions (one file per domain)
- `artifacts/api-server/src/routes/` — Express route handlers (dean-list, workshops, settings)
- `artifacts/api-server/src/lib/` — shared utilities (excel parser, certificate generator, mailer, workshop material generator)
- `artifacts/aau-platform/src/pages/` — React pages (dashboard, dean-list, workshops, settings)
- `data/uploads/` — uploaded Excel + Word template files (created at runtime)
- `data/certificates/` — generated certificate files (created at runtime)

## Architecture decisions

- **OpenAPI-first**: all API contracts live in `openapi.yaml`; hooks and Zod schemas are generated from it. Never hand-write types that codegen produces.
- **Email settings in DB**: SMTP credentials are stored in the `settings` table (key/value), not env vars, so admins can configure them through the UI.
- **Certificate generation**: Word templates use `{{placeholder}}` syntax (docxtemplater). Falls back to a plain-text certificate if no template is uploaded.
- **Workshop materials**: Generated entirely server-side from a template system in `lib/workshop-materials.ts` — no external AI service needed.
- **PWA**: Web app manifest + service worker included; users can install to home screen.

## Modules

### Module 1: Dean's List Certificate Management
- Upload Excel file (flexible column mapping) + optional Word template
- Auto-generates personalized certificates (.docx) for every student
- Bulk email sending via configured SMTP with certificate attachment
- Email log with status tracking (sent/failed)

### Module 2: Workshop & Orientation Management
- Create/manage workshops, orientations, events, seminars
- One-click material generation: email invitation, reminder email, WhatsApp text, social media caption, flyer text
- Filter by semester, academic year, and type
- Copy-to-clipboard for all generated materials

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After every OpenAPI spec change, run `pnpm --filter @workspace/api-spec run codegen` — it also rewrites `lib/api-zod/src/index.ts` and `lib/api-client-react/src/index.ts` so those must not be manually edited (the codegen script patches them).
- The `workshops/stats` route must be declared BEFORE `workshops/:workshopId` in the router to avoid the catch-all matching it first.
- `date` columns use `{ mode: "string" }` — keep as `YYYY-MM-DD` strings; never pass `Date` objects to the DB insert.
- Multer uploads go to `data/uploads/` (created at startup via `ensureDataDirs()`); certificate output goes to `data/certificates/`.
