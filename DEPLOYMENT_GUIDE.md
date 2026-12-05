# Deployment Guide

## Mode A: GitHub Pages demo (ready)
1. Copy this project's contents into your repo `dermusaa/JusticeLaw` (replace the old frontend; keep `backend/`).
2. On a machine with internet: `cd frontend && npm install && npm run build`. Fix anything the real toolchain reports (the project was verified with a substitute bundler, see TEST_REPORT.md). Commit the generated `frontend/package-lock.json`, then change `npm install` to `npm ci` in `.github/workflows/deploy-pages.yml`.
3. Push to `main`. In the repo: Settings > Pages > Source: **GitHub Actions**.
4. The site appears at https://dermusaa.github.io/JusticeLaw/. Routing uses `#/` URLs, so refresh and direct links work with no server rewrites. The Vite base path is `/JusticeLaw/` (override with `VITE_BASE`).

Do not enter real information in the demo. It has no server.

## Mode B: full stack (NOT complete)
The backend in `backend/` provides auth (Argon2id, server sessions, CSRF), cases, contact requests, audit log and a Prisma schema. Still required before production:
- Generate and commit Prisma migrations: `cd backend && npx prisma migrate dev --name init`.
- Build the missing endpoints listed in PROGRESS.md (CRUD for lawyers, practice areas, articles, case studies, settings; documents; messaging; notifications; appointments).
- Wire the new frontend to the API. `docs/legacy-frontend-fullstack/src/services/api.js` shows the existing client; the demo store in `frontend/src/data/store.jsx` is the interface to replace (same add/update/remove shape).
- Host the backend (any Node host) plus managed PostgreSQL. Set `DATABASE_URL`, `SESSION_SECRET`, `CLIENT_ORIGIN` (the exact frontend origin, for CORS) from `.env.example`. Serve over HTTPS only. Health check: add a `/health` route if not present.
- Local services: `docker compose up` starts the database and API per `docker-compose.yml`.
GitHub Pages cannot run Node.js or PostgreSQL.
