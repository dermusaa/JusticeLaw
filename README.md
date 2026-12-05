# JusticeLaw

A premium dark-and-gold law-firm website, built as a **portfolio demonstration**. Every person, case, statistic and testimonial is fictional.

| Part | State |
|---|---|
| `frontend/` React + Vite site, **demo mode** (GitHub Pages ready) | Built and browser-tested with a substitute bundler (see TEST_REPORT.md) |
| `backend/` Express + Prisma + PostgreSQL API | Carried over unchanged from your ZIP; **not run or tested here** |
| `docs/legacy-frontend-fullstack/` | Your previous frontend, wired to the API; kept as the starting point for full-stack wiring |

## Run the demo locally (Windows)
Double-click `START-PREVIEW.bat` (needs Node.js 18+ and internet for the first `npm install`). Open http://localhost:5173/.

Manual: `cd frontend && npm install && npm run dev`.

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
No photographs were available, so images are original SVG illustrations (`frontend/src/components/Art.jsx`). Swap in licensed photos by replacing those components with `<img>` tags (put files in `frontend/public/images/`, WebP recommended). Fonts load from Google Fonts with Georgia / system fallbacks.

## Deploy
See `DEPLOYMENT_GUIDE.md` (GitHub Pages demo and the full-stack plan), `SECURITY_REPORT.md`, `TEST_REPORT.md`.

## Project layout
```
frontend/            demo-mode React app
backend/             API, Prisma schema, tests (unchanged)
docs/legacy-frontend-fullstack/   previous API-wired frontend
tools/verify/        build, screenshot and e2e scripts used for verification
.github/workflows/   GitHub Pages deployment
screenshots/         verification screenshots
```
