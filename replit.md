# AutoEvalSwiss — Build Contract (Replit)

## Product
**Name:** AutoEvalSwiss  
**Tagline:** Vehicle valuation & purchase service  
**Operator (trust line):** Operated by TED Automobile (Switzerland)

## Objectives (MVP)
Digital intake + qualification + pricing interface:
- Seller submits vehicle dossier
- Admin reviews and sets indicative offer + status
- Later: dossier PDF with links to uploads

## Runtime
- Replit only (NO Vercel)

## Stack (Current)
- Frontend: Vite + React + TypeScript
- Backend: Node server in `server/`
- Styling: Tailwind (already present)
- Persistence (MVP): JSON file `server/storage/submissions.json`
- AI: none in MVP

## Languages (FR / EN / DE)
- Default: FR
- Supported: FR / EN / DE
- MVP i18n: dictionary-based (no library)
- Admin UI: EN only for MVP

## Screens (MVP)
Frontend:
- /         landing
- /sell     intake (FR/EN/DE)
- /admin    login + list (EN)
- /admin/:id detail + update (EN)

Backend API:
- POST /api/submit
- POST /api/admin/login
- POST /api/admin/logout
- GET  /api/admin/submissions
- GET  /api/admin/submissions/:id
- POST /api/admin/submissions/:id

## Data contract (shared)
Create `shared/types.ts`:
- Status: "new" | "reviewing" | "offered" | "rejected"
- Submission + FileRef (as defined in previous messages)

## Store abstraction (must)
Create `server/storage/store.ts`:
interface Store {
  listSubmissions(): Promise<Submission[]>
  getSubmission(id: string): Promise<Submission | null>
  createSubmission(input: Submission): Promise<void>
  updateSubmission(id: string, patch: Partial<Submission>): Promise<void>
  addFile(file: FileRef): Promise<void>
}
Rule: API routes must only use Store (no direct JSON touching).

## Admin auth (MVP)
Env:
- ADMIN_PASSWORD
- ADMIN_SESSION_SECRET
Cookie: admin_session (httpOnly, signed)

## Prompting protocol (low energy)
- No deployment
- No Vercel mention
- Touch only allowed files
- No new dependencies
- Output only changed files + REPORT
