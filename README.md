# JusticeLaw

A premium dark-and-gold law-firm website, built as a **portfolio demonstration**. Every person, case, statistic and testimonial is fictional.

| Part | State |
|---|---|
| `frontend/` React + Vite site | Browser-only demo and PostgreSQL-backed API mode |
| `backend/` Express + Prisma + PostgreSQL API | Accounts, sessions, consultations, case and content management, and role-scoped portals |
| `docs/legacy-frontend-fullstack/` | Historical frontend reference |

## Run the demo locally (Windows)
Double-click `START-PREVIEW.bat` with Node.js 22.12 or newer. Open http://localhost:5173/.

In a PowerShell terminal, run `npm.cmd ci` from `frontend`, set `$env:VITE_API_URL='/'` to select demo mode even if a local API configuration exists, then run `npm.cmd run dev`. The default Vite base is `/JusticeLaw/`.

## Run with PostgreSQL locally

1. From `backend`, configure `backend/.env` using the root `.env.example` as a reference. Keep your existing `DATABASE_URL`, set a private random `SESSION_SECRET`, and set `CLIENT_ORIGIN=http://localhost:5173` and `TRUST_PROXY_HOPS=0` for a direct local connection.
2. Run the following commands from the backend directory. The SQL adds only the site content table and can run again safely.

   ```powershell
   npm.cmd ci
   npm.cmd run prisma:generate
   npm.cmd exec prisma -- db execute --schema prisma/schema.prisma --file prisma/site-content.sql
   npm.cmd run dev
   ```

   For a new, empty database, initialize it first with `npm.cmd exec prisma -- db push`, then run `npm.cmd run seed` for public sample content and `npm.cmd run create-admin` to provision an administrator. Use the existing admin account when continuing an existing database.
3. In another PowerShell terminal, from `frontend`, run:

   ```powershell
   npm.cmd ci
   $env:VITE_API_URL = 'http://localhost:4000'
   npm.cmd run dev -- --port 5173 --strictPort
   ```

   Open http://localhost:5173/JusticeLaw/#/login. Use the same host spelling in the frontend URL, API URL and backend origin.
4. Set `SMTP_URL`, `MAIL_FROM`, and `CLIENT_WEB_URL=http://localhost:5173/JusticeLaw/` to deliver verification and recovery links. New accounts must verify their email. Existing verified accounts can sign in without SMTP.

## Demo accounts (not real security)
Password `demo1234`, or use the one-click buttons on the Client Portal login:
`client@demo.justicelaw.test`, `lawyer@demo.justicelaw.test`, `admin@demo.justicelaw.test`.
Accounts, the password and all data live in the browser bundle and localStorage. Anything you add stays in your browser only. Use **Settings > Reset demo data** to restore the seed.

## What works in the demo
- Public pages, practice area / lawyer / case study / article detail pages, 404.
- Consultation form: validation, honeypot, throttle, loading and success states; requests appear in Admin > Consultations.
- Admin: stats, cases chart, CRUD with search, filter, pagination and confirm dialogs for cases, consultations, clients, lawyers, blog, pages, practice areas, case studies, users; site and homepage settings; audit log.
- Client portal: own cases, documents (name only, nothing uploaded), consultations, messages, notifications, profile. Lawyer dashboard: assigned cases with status updates, clients, appointments, calendar, messages.

## Images
The ten high-resolution photographs in `frontend/public/images/` are used as supplied (nothing regenerated). They are referenced through `frontend/src/components/Art.jsx` and respect the Vite base path. `reference-assets/` holds only the original low-resolution crops and is not used by the site.

## Feature status
| Feature | Status |
|---|---|
| Demo mode | GitHub Pages and local preview use browser storage |
| Admin API mode | Dashboard metrics, consultation status, case and account management, blog publishing, pages, website settings and audit log |
| Client and lawyer API mode | Scoped cases, lawyer case updates, appointments, calendar, document metadata, existing conversation threads, profile and notifications |
| Remaining portal workflows | File transfer, appointment scheduling, and opening new conversation threads require additional endpoints |

## Motion and smooth scrolling
`frontend/src/motion.js` adds subtle fade-up entrances (IntersectionObserver + CSS) and CSS smooth scrolling, disabled under `prefers-reduced-motion`. Icons are the project's inline SVG set (`components/Icons.jsx`).

## Deploy
See `DEPLOYMENT_GUIDE.md` (GitHub Pages demo and the full-stack plan), `SECURITY_REPORT.md`, `TEST_REPORT.md`.

## Project layout
```
frontend/            React app with demo and API modes
backend/             Express API, Prisma schema and tests
docs/legacy-frontend-fullstack/   previous API-wired frontend
tools/verify/        build, screenshot and e2e scripts used for verification
.github/workflows/   GitHub Pages deployment
screenshots/         verification screenshots
```
